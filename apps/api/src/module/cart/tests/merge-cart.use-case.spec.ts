import { MergeCartUseCase } from '../use-cases/merge-cart.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findCartByCustomerId: jest.fn().mockResolvedValue({
      id: 'guest-cart',
      items: [],
    }),
    updateCartItemQuantity: jest.fn().mockResolvedValue({}),
    deleteCartItem: jest.fn().mockResolvedValue({}),
    updateCartItem: jest.fn().mockResolvedValue({}),
    updateOrdersCustomer: jest.fn().mockResolvedValue({}),
    updateAddressesCustomer: jest.fn().mockResolvedValue({}),
    updateCouponUsagesCustomer: jest.fn().mockResolvedValue({}),
    ...overrides,
  } as any;
}

describe('MergeCartUseCase', () => {
  it('does nothing when guest customer is missing or same as user', async () => {
    const repository = makeRepository();
    const getCartUseCase = { execute: jest.fn() } as any;
    const useCase = new MergeCartUseCase(repository, getCartUseCase);

    await useCase.execute('', 'user-1');
    await useCase.execute('user-1', 'user-1');

    expect(repository.findCartByCustomerId).not.toHaveBeenCalled();
    expect(getCartUseCase.execute).not.toHaveBeenCalled();
  });

  it('merges matching items and moves new guest items to user cart', async () => {
    const guestItems = [
      {
        id: 'guest-item-1',
        product_id: 'product-1',
        variant_id: null,
        quantity: 2,
        product: { quantity: 10, inventory: null },
        variant: null,
      },
      {
        id: 'guest-item-2',
        product_id: 'product-2',
        variant_id: 'variant-2',
        quantity: 1,
        product: { quantity: 1, inventory: null },
        variant: { quantity: 3, inventory: null },
      },
    ];
    const repository = makeRepository({
      findCartByCustomerId: jest.fn().mockResolvedValue({
        id: 'guest-cart',
        items: guestItems,
      }),
    });
    const getCartUseCase = {
      execute: jest.fn().mockResolvedValue({
        id: 'user-cart',
        items: [
          {
            id: 'user-item-1',
            product_id: 'product-1',
            variant_id: null,
            quantity: 3,
          },
        ],
      }),
    } as any;
    const useCase = new MergeCartUseCase(repository, getCartUseCase);

    await useCase.execute('guest-1', 'user-1');

    expect(repository.updateCartItemQuantity).toHaveBeenCalledWith(
      'user-item-1',
      5,
    );
    expect(repository.deleteCartItem).toHaveBeenCalledWith('guest-item-1');
    expect(repository.updateCartItem).toHaveBeenCalledWith('guest-item-2', {
      cart_id: 'user-cart',
    });
    expect(repository.updateOrdersCustomer).toHaveBeenCalledWith(
      'guest-1',
      'user-1',
    );
    expect(repository.updateAddressesCustomer).toHaveBeenCalledWith(
      'guest-1',
      'user-1',
    );
    expect(repository.updateCouponUsagesCustomer).toHaveBeenCalledWith(
      'guest-1',
      'user-1',
    );
  });
});
