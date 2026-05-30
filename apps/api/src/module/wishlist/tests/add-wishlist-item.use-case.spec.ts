import { customer_tier, product_status } from '@prisma/client';
import { AddWishlistItemUseCase } from '../use-cases/add-wishlist-item.use-case';

function makeProduct(overrides: Record<string, unknown> = {}) {
  return {
    id: 'product-1',
    name: 'Product',
    is_deleted: false,
    status: product_status.ACTIVE,
    base_price: 100,
    sale_price: 80,
    wholesale_price: 70,
    variants: [],
    ...overrides,
  };
}

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    findCustomerTier: jest
      .fn()
      .mockResolvedValue({ customer_tier: customer_tier.MEMBER }),
    findActiveProductWithVariants: jest.fn().mockResolvedValue(makeProduct()),
    upsertWishlist: jest.fn().mockResolvedValue({ id: 'wishlist-1' }),
    findWishItem: jest.fn().mockResolvedValue(null),
    deleteWishItem: jest.fn().mockResolvedValue({}),
    createWishItem: jest.fn().mockResolvedValue({ id: 'wish-item-1' }),
    ...overrides,
  } as any;
}

describe('AddWishlistItemUseCase', () => {
  it('rejects unavailable products before writing wishlist items', async () => {
    const repository = makeRepository({
      findActiveProductWithVariants: jest.fn().mockResolvedValue(null),
    });
    const useCase = new AddWishlistItemUseCase(repository);

    await expect(
      useCase.execute({ product_id: 'product-1' } as any, 'customer-1'),
    ).rejects.toThrow('Product not found');
    expect(repository.upsertWishlist).not.toHaveBeenCalled();
  });

  it('adds a new wishlist item with resolved product price', async () => {
    const repository = makeRepository();
    const useCase = new AddWishlistItemUseCase(repository);

    await expect(
      useCase.execute({ product_id: 'product-1' } as any, 'customer-1'),
    ).resolves.toEqual({
      action: 'ADDED',
      wishItem: { id: 'wish-item-1' },
    });

    expect(repository.createWishItem).toHaveBeenCalledWith({
      wishlist_id: 'wishlist-1',
      product_id: 'product-1',
      variant_id: null,
      product_name: 'Product',
      variant_name: null,
      price: 80,
    });
  });

  it('adds variant wishlist items with wholesale price for wholesale customers', async () => {
    const repository = makeRepository({
      findCustomerTier: jest
        .fn()
        .mockResolvedValue({ customer_tier: customer_tier.WHOLESALE }),
      findActiveProductWithVariants: jest.fn().mockResolvedValue(
        makeProduct({
          variants: [
            {
              id: 'variant-1',
              name: 'Blue',
              price: 90,
              wholesale_price: 65,
            },
          ],
        }),
      ),
    });
    const useCase = new AddWishlistItemUseCase(repository);

    await useCase.execute(
      { product_id: 'product-1', variant_id: 'variant-1' } as any,
      'customer-1',
    );

    expect(repository.createWishItem).toHaveBeenCalledWith(
      expect.objectContaining({
        variant_id: 'variant-1',
        variant_name: 'Blue',
        price: 65,
      }),
    );
  });

  it('removes an existing wishlist item as a toggle action', async () => {
    const repository = makeRepository({
      findWishItem: jest.fn().mockResolvedValue({ id: 'wish-item-1' }),
    });
    const useCase = new AddWishlistItemUseCase(repository);

    await expect(
      useCase.execute({ product_id: 'product-1' } as any, 'customer-1'),
    ).resolves.toEqual({
      action: 'REMOVED',
      wishItem: null,
    });

    expect(repository.deleteWishItem).toHaveBeenCalledWith('wish-item-1');
    expect(repository.createWishItem).not.toHaveBeenCalled();
  });
});
