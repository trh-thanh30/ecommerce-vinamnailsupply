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
    // ─── 1. Validate product ───────────────────────────────────────
    const product = await this.prisma.product.findUnique({
      where: { id: dto.product_id },
      include: {
        variants: {
          where: { is_active: true, is_deleted: false },
        },
      },
    });

    if (
      !product ||
      product.is_deleted ||
      product.status !== product_status.ACTIVE
    ) {
      throw new NotFoundError('Product not found');
    }

    // ─── 2. Check variant requirement ─────────────────────────────
    const hasVariants = product.variants.length > 0;

    if (hasVariants && !dto.variant_id) {
      throw new BadRequestError(
        'Product has variants, please select a specific variant',
      );
    }

    // ─── 3. Validate variant (chỉ khi được cung cấp) ──────────────
    // FIX: không gọi findUnique khi variant_id = undefined/null
    let variantName: string | null = null;
    let itemPrice = product.sale_price ?? product.base_price;

    if (dto.variant_id) {
      const variant = product.variants.find((v) => v.id === dto.variant_id);
      // Dùng data đã include sẵn — không cần thêm query DB

      if (!variant) {
        throw new BadRequestError(
          'Variant not found or does not belong to this product',
        );
      }

      variantName = variant.name;
      itemPrice = variant.price;
    }

    // ─── 4. Find or create wishlist ────────────────────────────────
    let newGuestId: string | null = null;

    const wishlist = await (async () => {
      if (userId) {
        // Logged-in user: upsert by user_id
        return this.prisma.wishlist.upsert({
          where: { user_id: userId },
          create: { user_id: userId },
          update: {},
        });
      }

      // Guest: tạo guest_id mới nếu chưa có
      const resolvedGuestId = guestId ?? uuidv4();
      if (!guestId) {
        newGuestId = resolvedGuestId;
      }

      return this.prisma.wishlist.upsert({
        where: { guest_id: resolvedGuestId },
        create: { guest_id: resolvedGuestId },
        update: {},
      });
    })();

    // ─── 5. Toggle wish item (add nếu chưa có, remove nếu đã có) ──
    const existing = await this.prisma.wishItem.findFirst({
      where: {
        wishlist_id: wishlist.id,
        product_id: dto.product_id,
        variant_id: dto.variant_id ?? null, // ← filter đúng item
      },
    });

    if (existing) {
      // Toggle off — xóa item
      await this.prisma.wishItem.delete({
        where: { id: existing.id }, // ← chỉ cần PK
      });
      return { guestId: newGuestId, wishItem: null, action: 'REMOVED' };
    }

    // Toggle on — thêm item mới
    const wishItem = await this.prisma.wishItem.create({
      data: {
        wishlist_id: wishlist.id,
        product_id: dto.product_id,
        variant_id: dto.variant_id ?? null,
        product_name: product.name,
        variant_name: variantName,
        price: itemPrice,
      },
    });

    return { guestId: newGuestId, wishItem, action: 'ADDED' };
  }

  async findAll() {}
  async removeAll() {}
}
