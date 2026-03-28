import { Injectable } from '@nestjs/common';
import { AddWishListDto } from './dto/add-wishlist.dto';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { product_status, WishItem } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

interface AddWishlistResult {
  guestId: string | null;
  wishItem: WishItem | null;
  action: 'ADDED' | 'REMOVED';
}

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async addItem(
    dto: AddWishListDto,
    userId: string | null,
    guestId: string | null,
  ): Promise<AddWishlistResult> {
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
    let itemPrice = product.sale_price ?? product.base_price;

    if (dto.variant_id) {
      const variant = product.variants.find((v) => v.id === dto.variant_id);
      if (!variant) {
        throw new BadRequestError(
          'Variant not found or does not belong to this product',
        );
      }
      variantName = variant.name;
      itemPrice = variant.price;
    }

    let newGuestId: string | null = null;

    const wishlist = await (async () => {
      if (userId) {
        return this.prisma.wishlist.upsert({
          where: { user_id: userId },
          create: { user_id: userId },
          update: {},
        });
      }
      const resolvedGuestId = guestId ?? uuidv4();
      if (!guestId) newGuestId = resolvedGuestId;
      return this.prisma.wishlist.upsert({
        where: { guest_id: resolvedGuestId },
        create: { guest_id: resolvedGuestId },
        update: {},
      });
    })();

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
      return { guestId: newGuestId, wishItem: null, action: 'REMOVED' };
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

    return { guestId: newGuestId, wishItem, action: 'ADDED' };
  }

  async findAll(userId: string | null, guestId: string | null) {
    //  Fix: OR logic thay vì AND
    const where = userId ? { user_id: userId } : { guest_id: guestId };

    return this.prisma.wishlist.findFirst({
      where,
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

  async removeAll(userId: string | null, guestId: string | null) {
    const where = userId ? { user_id: userId } : { guest_id: guestId };

    const wishlist = await this.prisma.wishlist.findFirst({ where });
    if (!wishlist) throw new NotFoundError('Wishlist not found');

    await this.prisma.wishItem.deleteMany({
      where: { wishlist_id: wishlist.id },
    });

    return true;
  }

  async mergeGuestWishList(userId: string, guestId: string) {
    const guestWishlist = await this.prisma.wishlist.findUnique({
      where: { guest_id: guestId },
      include: { items: true },
    });

    // Không có guest wishlist hoặc rỗng → không cần merge
    if (!guestWishlist || guestWishlist.items.length === 0) return true;

    //  Upsert user wishlist
    const userWishlist = await this.prisma.wishlist.upsert({
      where: { user_id: userId },
      create: { user_id: userId },
      update: {},
    });

    //  Fix: chỉ map các field cần thiết, thêm skipDuplicates
    await this.prisma.wishItem.createMany({
      data: guestWishlist.items.map((item) => ({
        wishlist_id: userWishlist.id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        product_name: item.product_name,
        variant_name: item.variant_name,
        price: item.price,
      })),
      skipDuplicates: true, //  bỏ qua item đã tồn tại trong user wishlist
    });

    //  Xóa guest wishlist (cascade xóa items)
    await this.prisma.wishlist.delete({
      where: { id: guestWishlist.id }, // dùng PK thay vì guest_id
    });

    return true;
  }
}
