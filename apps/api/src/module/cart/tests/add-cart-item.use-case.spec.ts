import { AddCartItemUseCase } from '../use-cases/add-cart-item.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findProductForCart: jest.fn().mockResolvedValue({
      id: 'product-1',
      quantity: 5,
      inventory: null,
      variants: [],
    }),
    findCartItem: jest.fn().mockResolvedValue(null),
    updateCartItemQuantity: jest.fn().mockResolvedValue({ id: 'item-1' }),
    createCartItem: jest.fn().mockResolvedValue({ id: 'item-1' }),
    ...overrides,
  } as any;
}

function makeGetCartUseCase(cart: Record<string, unknown> | null = null) {
  return {
    execute: jest.fn().mockResolvedValue(cart ?? { id: 'cart-1', items: [] }),
  } as any;
}

describe('AddCartItemUseCase', () => {
  it('rejects missing cart and product', async () => {
    await expect(
      new AddCartItemUseCase(makeRepository(), makeGetCartUseCase({})).execute(
        { product_id: 'product-1', quantity: 1 } as any,
        'customer-1',
      ),
    ).rejects.toThrow('Cart is not found');

    await expect(
      new AddCartItemUseCase(
        makeRepository({
          findProductForCart: jest.fn().mockResolvedValue(null),
        }),
        makeGetCartUseCase(),
      ).execute({ product_id: 'product-1', quantity: 1 } as any, 'customer-1'),
    ).rejects.toThrow('Product not found');
  });

  it('requires an active selected variant when product has variants', async () => {
    const repository = makeRepository({
      findProductForCart: jest.fn().mockResolvedValue({
        id: 'product-1',
        quantity: 10,
        variants: [
          {
            id: 'variant-1',
            is_active: false,
            quantity: 10,
            inventory: null,
          },
        ],
      }),
    });
    const useCase = new AddCartItemUseCase(repository, makeGetCartUseCase());

    await expect(
      useCase.execute({ product_id: 'product-1', quantity: 1 } as any, 'c-1'),
    ).rejects.toThrow('Product has variants, please select a variant');

    await expect(
      useCase.execute(
        {
          product_id: 'product-1',
          variant_id: 'variant-1',
          quantity: 1,
        } as any,
        'c-1',
      ),
    ).rejects.toThrow('Variant is not active');
  });

  it('creates a new cart item when no matching item exists', async () => {
    const repository = makeRepository();
    const useCase = new AddCartItemUseCase(repository, makeGetCartUseCase());

    await useCase.execute(
      { product_id: 'product-1', quantity: 2 } as any,
      'customer-1',
    );

    expect(repository.createCartItem).toHaveBeenCalledWith({
      cart_id: 'cart-1',
      product_id: 'product-1',
      variant_id: null,
      quantity: 2,
    });
    expect(repository.updateCartItemQuantity).not.toHaveBeenCalled();
  });

  it('adds quantity to existing item and validates total requested stock', async () => {
    const repository = makeRepository({
      findCartItem: jest.fn().mockResolvedValue({ id: 'item-1', quantity: 2 }),
    });
    const useCase = new AddCartItemUseCase(repository, makeGetCartUseCase());

    await useCase.execute(
      { product_id: 'product-1', quantity: 3 } as any,
      'customer-1',
    );

    expect(repository.updateCartItemQuantity).toHaveBeenCalledWith('item-1', 5);

    await expect(
      useCase.execute(
        { product_id: 'product-1', quantity: 4 } as any,
        'customer-1',
      ),
    ).rejects.toThrow('Only 5 item(s) available in stock');
  });
});
