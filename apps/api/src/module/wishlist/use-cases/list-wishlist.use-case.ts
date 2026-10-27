import { Injectable } from '@nestjs/common';
import { WishlistRepository } from '../repositories/wishlist.repository';

@Injectable()
export class ListWishlistUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  execute(customerId: string) {
    return this.wishlistRepository.findWishlistForList(customerId);
  }
}
