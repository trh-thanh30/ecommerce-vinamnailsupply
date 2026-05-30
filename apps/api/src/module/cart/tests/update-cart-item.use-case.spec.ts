import { UpdateCartItemUseCase } from '../use-cases/update-cart-item.use-case';

describe('UpdateCartItemUseCase', () => {
  it('rejects unknown cart items', async () => {
    const repository = {
      findCartItemById: jest.fn().mockResolvedValue(null),
      updateCartItem: jest.fn(),
    } as any;
    const useCase = new UpdateCartItemUseCase(repository, {
      execute: jest.fn().mockResolvedValue({ id: 'cart-1' }),
    } as any);

    await expect(
      useCase.execute('item-1', { quantity: 1 } as any, 'customer-1'),
    ).rejects.toThrow('Cart item not found');
    expect(repository.updateCartItem).not.toHaveBeenCalled();
  });

  it('validates stock and updates item quantity', async () => {
    const repository = {
      findCartItemById: jest.fn().mockResolvedValue({
        id: 'item-1',
        product: { quantity: 10, inventory: { quantity: 6, reserved: 2 } },
        variant: null,
      }),
      updateCartItem: jest.fn().mockResolvedValue({ id: 'item-1' }),
    } as any;
    const useCase = new UpdateCartItemUseCase(repository, {
      execute: jest.fn().mockResolvedValue({ id: 'cart-1' }),
    } as any);

    await useCase.execute('item-1', { quantity: 4 } as any, 'customer-1');

    expect(repository.findCartItemById).toHaveBeenCalledWith(
      'item-1',
      'cart-1',
    );
    expect(repository.updateCartItem).toHaveBeenCalledWith('item-1', {
      quantity: 4,
    });

    await expect(
      useCase.execute('item-1', { quantity: 5 } as any, 'customer-1'),
    ).rejects.toThrow('Only 4 item(s) available in stock');
  });
});
