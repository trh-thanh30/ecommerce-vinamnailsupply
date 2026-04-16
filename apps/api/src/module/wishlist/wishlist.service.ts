import { Injectable } from '@nestjs/common';
import { customer_tier, product_status, WishItem } from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AddWishListDto } from './dto/add-wishlist.dto';

interface AddWishlistResult {
  wishItem: WishItem | null;
  action: 'ADDED' | 'REMOVED';
}

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async addItem(
    dto: AddWishListDto,
    customerId: string,
  ): Promise<AddWishlistResult> {
    const customerTier = await this.getCustomerTier(customerId);
    const product = await this.prisma.product.findUnique({
      where: { id: dto.product_id },
      include: {
        variants: { where: { is_active: true, is_deleted: false } },
      },
    });

    if (
      !product ||
      product.is_deleted ||
      product.status !== product_status.ACTIVE
    ) {
      throw new NotFoundError('Product not found');
    }

    const hasVariants = product.variants.length > 0;
    if (hasVariants && !dto.variant_id) {
      throw new BadRequestError(
        'Product has variants, please select a specific variant',
      );
    }

    let variantName: string | null = null;
    let itemPrice = resolveEffectivePrice({
      salePrice: product.sale_price,
      basePrice: product.base_price,
      wholesalePrice: product.wholesale_price,
      customerTier,
    });

    if (dto.variant_id) {
      const variant = product.variants.find((v) => v.id === dto.variant_id);
      if (!variant) {
        throw new BadRequestError(
          'Variant not found or does not belong to this product',
        );
      }
      variantName = variant.name;
      itemPrice = resolveEffectivePrice({
        variantPrice: variant.price,
        variantWholesalePrice: variant.wholesale_price,
        salePrice: product.sale_price,
        basePrice: product.base_price,
        wholesalePrice: product.wholesale_price,
        customerTier,
      });
    }

    const wishlist = await this.prisma.wishlist.upsert({
      where: { customer_id: customerId },
      create: { customer_id: customerId },
      update: {},
    });

    const variantId = dto.variant_id || null;
    const existing = await this.prisma.wishItem.findFirst({
      where: {
        wishlist_id: wishlist.id,
        product_id: dto.product_id,
        variant_id: variantId,
      },
    });

    if (existing) {
      await this.prisma.wishItem.delete({ where: { id: existing.id } });
      return { wishItem: null, action: 'REMOVED' };
    }

    const wishItem = await this.prisma.wishItem.create({
      data: {
        wishlist_id: wishlist.id,
        product_id: dto.product_id,
        variant_id: variantId,
        product_name: product.name,
        variant_name: variantName,
        price: itemPrice,
      },
      include: {
        product: {
          select: {
            images: true,
            slug: true,
            category_id: true,
            category_name: true,
            brand_id: true,
            brand_name: true,
            view_count: true,
            quantity: true,
          },
        },
        variant: {
          select: {
            image_url: true,
          },
        },
      },
    });

    return { wishItem, action: 'ADDED' };
  }

  async findAll(customerId: string) {
    return this.prisma.wishlist.findFirst({
      where: { customer_id: customerId },
      include: {
        items: {
          include: {
            product: {
              select: {
                images: true,
                slug: true,
                category_id: true,
                category_name: true,
                brand_id: true,
                brand_name: true,
                view_count: true,
                quantity: true,
                is_featured: true,
              },
            },
            variant: {
              select: {
                image_url: true,
              },
            },
          },
          orderBy: { added_at: 'desc' },
        },
      },
    });
  }

  async removeAll(customerId: string) {
    const wishlist = await this.prisma.wishlist.findFirst({
      where: { customer_id: customerId },
    });
    if (!wishlist) throw new NotFoundError('Wishlist not found');

    await this.prisma.wishItem.deleteMany({
      where: { wishlist_id: wishlist.id },
    });

    return true;
  }

  async mergeWishlist(guestCustomerId: string, userCustomerId: string) {
    if (!guestCustomerId || guestCustomerId === userCustomerId) return;

    const [guestWishlist, userWishlist] = await Promise.all([
      this.prisma.wishlist.findUnique({
        where: { customer_id: guestCustomerId },
        include: { items: true },
      }),
      this.prisma.wishlist.upsert({
        where: { customer_id: userCustomerId },
        create: { customer_id: userCustomerId },
        update: {},
        include: { items: true },
      }),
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
      await this.prisma.wishItem.updateMany({
        where: { id: { in: itemsToMove.map((i) => i.id) } },
        data: { wishlist_id: userWishlist.id },
      });
    }

    // Clean up guest wishlist leftovers (duplicates that weren't moved)
    await this.prisma.wishItem.deleteMany({
      where: { wishlist_id: guestWishlist.id },
    });
  }

  private async getCustomerTier(customerId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { user: { select: { customer_tier: true } } },
    });

    return customer?.user?.customer_tier ?? customer_tier.MEMBER;
  }
}
