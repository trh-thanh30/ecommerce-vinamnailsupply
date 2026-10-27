import { Injectable } from '@nestjs/common';
import { WishlistRepository } from '../repositories/wishlist.repository';

@Injectable()
export class MergeWishlistUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(guestCustomerId: string, userCustomerId: string) {
    if (!guestCustomerId || guestCustomerId === userCustomerId) return;

    const [guestWishlist, userWishlist] = await Promise.all([
      this.wishlistRepository.findWishlistWithItems(guestCustomerId),
      this.wishlistRepository.upsertWishlistWithItems(userCustomerId),
    ]);

    if (!guestWishlist || guestWishlist.items.length === 0) return;

    const userProductVariantKeys = new Set(
      userWishlist.items.map((item) => `${item.product_id}-${item.variant_id}`),
    );

    const itemsToMove = guestWishlist.items.filter(
      (item) =>
        !userProductVariantKeys.has(`${item.product_id}-${item.variant_id}`),
    );

    if (itemsToMove.length > 0) {
      await this.wishlistRepository.updateWishItemsWishlist(
        itemsToMove.map((item) => item.id),
        userWishlist.id,
      );
    }

    await this.wishlistRepository.deleteWishlistItems(guestWishlist.id);
  }
}
