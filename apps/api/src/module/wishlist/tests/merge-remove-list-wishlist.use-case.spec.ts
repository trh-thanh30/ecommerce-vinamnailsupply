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
  it('delegates listing to repository', () => {
    const repository = {
      findWishlistForList: jest.fn().mockReturnValue({ id: 'wishlist-1' }),
    } as any;

    expect(new ListWishlistUseCase(repository).execute('customer-1')).toEqual({
      id: 'wishlist-1',
    });
    expect(repository.findWishlistForList).toHaveBeenCalledWith('customer-1');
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
