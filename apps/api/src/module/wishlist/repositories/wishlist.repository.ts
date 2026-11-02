import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

export const wishlistItemInclude = {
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
} satisfies Prisma.WishItemInclude;

export const wishlistListInclude = {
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
          sold_count: true,
          quantity: true,
          is_featured: true,
          base_price: true,
          sale_price: true,
          wholesale_price: true,
          tax_category_id: true,
          tax_category: true,
        },
      },
      variant: {
        select: {
          image_url: true,
          price: true,
          wholesale_price: true,
          quantity: true,
          is_active: true,
          sku: true,
        },
      },
    },
    orderBy: { added_at: 'desc' },
  },
} satisfies Prisma.WishlistInclude;

@Injectable()
export class WishlistRepository {
  constructor(private readonly prisma: PrismaService) {}

  findCustomerTier(customerId: string, client: DbClient = this.prisma) {
    return client.customer.findUnique({
      where: { id: customerId },
      select: { customer_tier: true },
    });
  }

  findActiveProductWithVariants(
    productId: string,
    client: DbClient = this.prisma,
  ) {
    return client.product.findUnique({
      where: { id: productId },
      include: {
        variants: { where: { is_active: true, is_deleted: false } },
      },
    });
  }

  upsertWishlist(customerId: string, client: DbClient = this.prisma) {
    return client.wishlist.upsert({
      where: { customer_id: customerId },
      create: { customer_id: customerId },
      update: {},
    });
  }

  upsertWishlistWithItems(customerId: string, client: DbClient = this.prisma) {
    return client.wishlist.upsert({
      where: { customer_id: customerId },
      create: { customer_id: customerId },
      update: {},
      include: { items: true },
    });
  }

  findWishlist(customerId: string, client: DbClient = this.prisma) {
    return client.wishlist.findFirst({
      where: { customer_id: customerId },
    });
  }

  findWishlistForList(customerId: string, client: DbClient = this.prisma) {
    return client.wishlist.findFirst({
      where: { customer_id: customerId },
      include: wishlistListInclude,
    });
  }

  findWishlistWithItems(customerId: string, client: DbClient = this.prisma) {
    return client.wishlist.findUnique({
      where: { customer_id: customerId },
      include: { items: true },
    });
  }

  findWishItem(params: {
    wishlistId: string;
    productId: string;
    variantId: string | null;
    client?: DbClient;
  }) {
    const { wishlistId, productId, variantId, client = this.prisma } = params;
    return client.wishItem.findFirst({
      where: {
        wishlist_id: wishlistId,
        product_id: productId,
        variant_id: variantId,
      },
    });
  }

  createWishItem(
    data: Prisma.WishItemUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.wishItem.create({
      data,
      include: wishlistItemInclude,
    });
  }

  deleteWishItem(id: string, client: DbClient = this.prisma) {
    return client.wishItem.delete({ where: { id } });
  }

  deleteWishlistItems(wishlistId: string, client: DbClient = this.prisma) {
    return client.wishItem.deleteMany({
      where: { wishlist_id: wishlistId },
    });
  }

  updateWishItemsWishlist(
    itemIds: string[],
    wishlistId: string,
    client: DbClient = this.prisma,
  ) {
    return client.wishItem.updateMany({
      where: { id: { in: itemIds } },
      data: { wishlist_id: wishlistId },
    });
  }
}
