import { Injectable } from '@nestjs/common';
import { customer_tier, WishItem } from '@prisma/client';
import { AddWishListDto } from '../dto/add-wishlist.dto';
import { WishlistRepository } from '../repository/wishlist.repository';
import {
  assertWishlistProductAvailable,
  resolveWishlistItemPrice,
  resolveWishlistVariant,
} from './wishlist-business-rules';

export interface AddWishlistResult {
  wishItem: WishItem | null;
  action: 'ADDED' | 'REMOVED';
}

@Injectable()
export class AddWishlistItemUseCase {
  constructor(private readonly wishlistRepository: WishlistRepository) {}

  async execute(
    dto: AddWishListDto,
    customerId: string,
  ): Promise<AddWishlistResult> {
    const customerTier = await this.getCustomerTier(customerId);
    const product = await this.wishlistRepository.findActiveProductWithVariants(
      dto.product_id,
    );

    assertWishlistProductAvailable(product);

    const variant = resolveWishlistVariant(product, dto.variant_id);
    const itemPrice = resolveWishlistItemPrice(product, customerTier, variant);

    const wishlist = await this.wishlistRepository.upsertWishlist(customerId);
    const variantId = variant?.id ?? null;
    const existing = await this.wishlistRepository.findWishItem({
      wishlistId: wishlist.id,
      productId: dto.product_id,
      variantId,
    });

    if (existing) {
      await this.wishlistRepository.deleteWishItem(existing.id);
      return { wishItem: null, action: 'REMOVED' };
    }

    const wishItem = await this.wishlistRepository.createWishItem({
      wishlist_id: wishlist.id,
      product_id: dto.product_id,
      variant_id: variantId,
      product_name: product.name,
      variant_name: variant?.name ?? null,
      price: itemPrice,
    });

    return { wishItem, action: 'ADDED' };
  }

  private async getCustomerTier(customerId: string) {
    const customer = await this.wishlistRepository.findCustomerTier(customerId);
    return customer?.user?.customer_tier ?? customer_tier.MEMBER;
  }
}
