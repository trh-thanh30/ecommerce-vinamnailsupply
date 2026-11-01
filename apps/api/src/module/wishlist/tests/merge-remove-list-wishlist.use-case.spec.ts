import { ListWishlistUseCase } from '../use-cases/list-wishlist.use-case';
import { MergeWishlistUseCase } from '../use-cases/merge-wishlist.use-case';
import { RemoveAllWishlistUseCase } from '../use-cases/remove-all-wishlist.use-case';

describe('MergeWishlistUseCase', () => {
  it('does nothing when guest customer is missing or same as user', async () => {
    const repository = {
      findWishlistWithItems: jest.fn(),
      upsertWishlistWithItems: jest.fn(),
    } as any;
    const useCase = new MergeWishlistUseCase(repository);

    await useCase.execute('', 'user-1');
    await useCase.execute('user-1', 'user-1');

    expect(repository.findWishlistWithItems).not.toHaveBeenCalled();
    expect(repository.upsertWishlistWithItems).not.toHaveBeenCalled();
  });

  it('moves non-duplicate guest items and deletes remaining guest items', async () => {
    const repository = {
      findWishlistWithItems: jest.fn().mockResolvedValue({
        id: 'guest-wishlist',
        items: [
          {
            id: 'guest-item-1',
            product_id: 'product-1',
            variant_id: null,
          },
          {
            id: 'guest-item-2',
            product_id: 'product-2',
            variant_id: 'variant-2',
          },
        ],
      }),
      upsertWishlistWithItems: jest.fn().mockResolvedValue({
        id: 'user-wishlist',
        items: [
          {
            id: 'user-item-1',
            product_id: 'product-1',
            variant_id: null,
          },
        ],
      }),
      updateWishItemsWishlist: jest.fn().mockResolvedValue({}),
      deleteWishlistItems: jest.fn().mockResolvedValue({}),
    } as any;
    const useCase = new MergeWishlistUseCase(repository);

    await useCase.execute('guest-1', 'user-1');

    expect(repository.updateWishItemsWishlist).toHaveBeenCalledWith(
      ['guest-item-2'],
      'user-wishlist',
    );
    expect(repository.deleteWishlistItems).toHaveBeenCalledWith(
      'guest-wishlist',
    );
  });
});

describe('ListWishlistUseCase', () => {
  it('resolves current wholesale prices instead of returning stored snapshots', async () => {
    const repository = {
      findCustomerTier: jest
        .fn()
        .mockResolvedValue({ customer_tier: 'WHOLESALE' }),
      findWishlistForList: jest.fn().mockResolvedValue({
        id: 'wishlist-1',
        items: [
          {
            id: 'wish-item-1',
            price: 20,
            product: {
              base_price: 18,
              sale_price: 16,
              wholesale_price: 12,
            },
            variant: null,
          },
        ],
      }),
    } as any;

    const result = await new ListWishlistUseCase(repository).execute(
      'customer-1',
    );

    expect(result).toMatchObject({
      id: 'wishlist-1',
      items: [
        {
          id: 'wish-item-1',
          price: 12,
          display_price: 12,
          display_compare_price: 16,
          price_tier: 'WHOLESALE',
        },
      ],
    });
    expect(result?.items[0]?.product).not.toHaveProperty('wholesale_price');
    expect(repository.findWishlistForList).toHaveBeenCalledWith('customer-1');
    expect(repository.findCustomerTier).toHaveBeenCalledWith('customer-1');
  });

  it('resolves current variant prices after an admin price update', async () => {
    const repository = {
      findCustomerTier: jest
        .fn()
        .mockResolvedValue({ customer_tier: 'MEMBER' }),
      findWishlistForList: jest.fn().mockResolvedValue({
        id: 'wishlist-1',
        items: [
          {
            id: 'wish-item-1',
            price: 30,
            product: {
              base_price: 25,
              sale_price: null,
              wholesale_price: 20,
            },
            variant: {
              price: 22,
              wholesale_price: 17,
            },
          },
        ],
      }),
    } as any;

    await expect(
      new ListWishlistUseCase(repository).execute('customer-1'),
    ).resolves.toMatchObject({
      items: [{ id: 'wish-item-1', price: 22 }],
    });
  });
});

describe('RemoveAllWishlistUseCase', () => {
  it('rejects missing wishlist', async () => {
    const repository = {
      findWishlist: jest.fn().mockResolvedValue(null),
      deleteWishlistItems: jest.fn(),
    } as any;
    const useCase = new RemoveAllWishlistUseCase(repository);

    await expect(useCase.execute('customer-1')).rejects.toThrow(
      'Wishlist not found',
    );
    expect(repository.deleteWishlistItems).not.toHaveBeenCalled();
  });

  it('deletes all items for an existing wishlist', async () => {
    const repository = {
      findWishlist: jest.fn().mockResolvedValue({ id: 'wishlist-1' }),
      deleteWishlistItems: jest.fn().mockResolvedValue({}),
    } as any;
    const useCase = new RemoveAllWishlistUseCase(repository);

    await expect(useCase.execute('customer-1')).resolves.toBe(true);
    expect(repository.deleteWishlistItems).toHaveBeenCalledWith('wishlist-1');
  });
});
