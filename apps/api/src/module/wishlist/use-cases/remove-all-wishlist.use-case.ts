import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { WishlistRepository } from '../repositories/wishlist.repository';

@Injectable()
export class RemoveAllWishlistUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(customerId: string) {
    const wishlist = await this.wishlistRepository.findWishlist(customerId);
    if (!wishlist) throw new NotFoundError('Wishlist not found');

    await this.wishlistRepository.deleteWishlistItems(wishlist.id);

    return true;
  }
}
