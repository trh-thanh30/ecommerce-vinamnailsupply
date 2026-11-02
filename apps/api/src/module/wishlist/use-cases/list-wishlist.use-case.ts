import { Injectable } from '@nestjs/common';
import { customer_tier } from '@prisma/client';
import { WishlistRepository } from '../repositories/wishlist.repository';
import { attachResolvedWishlistPrices } from './wishlist-business-rules';

@Injectable()
export class ListWishlistUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(customerId: string) {
    const [wishlist, customer] = await Promise.all([
      this.wishlistRepository.findWishlistForList(customerId),
      this.wishlistRepository.findCustomerTier(customerId),
    ]);

    if (!wishlist) {
      return null;
    }

    return attachResolvedWishlistPrices(
      wishlist,
      customer?.customer_tier ?? customer_tier.MEMBER,
    );
  }
}
