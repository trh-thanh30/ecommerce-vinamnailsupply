import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}
  async getCart(userId?: string, guestId?: string) {
    const orConditions: Prisma.CartWhereInput[] = [];
    if (userId) orConditions.push({ user_id: userId });
    if (guestId) orConditions.push({ guest_id: guestId });

    const cart = await this.prisma.cart.findFirst({
      where: {
        OR: orConditions.length > 0 ? orConditions : undefined,
      },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
          },
        },
      },
    });

    if (!cart) {
      return this.createCart(userId, guestId);
    }

    return cart;
  }

  private async createCart(userId?: string, guestId?: string) {
    return this.prisma.cart.create({
      data: {
        user_id: userId,
        guest_id: userId ? null : guestId,
      },
      include: {
        items: true,
      },
    });
  }

  async addItem(dto: AddCartItemDto, userId?: string, guestId?: string) {
    const cart = await this.getCart(userId, guestId);
    const product = await this.prisma.product.findUnique({
      where: { id: dto.product_id },
      include: {
        variants: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const hasVariants = product.variants && product.variants.length > 0;
    let variantId: string | null = null;

    if (hasVariants) {
      if (!dto.variant_id) {
        throw new BadRequestException(
          'This product has variants. Please select a variant.',
        );
      }
      const variant = product.variants.find((v) => v.id === dto.variant_id);
      if (!variant) {
        throw new NotFoundException('Variant not found');
      }
      variantId = variant.id;
    } else {
      // If product has no variants, ensure variant_id is null even if provided
      variantId = null;
    }

    const existingItem = await this.prisma.cartItem.findUnique({
      where: {
        cart_id_product_id_variant_id: {
          cart_id: cart.id,
          product_id: product.id,
          variant_id: variantId || '',
        },
      },
    });

    if (existingItem) {
      return this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + dto.quantity },
      });
    }

    return this.prisma.cartItem.create({
      data: {
        cart_id: cart.id,
        product_id: product.id,
        variant_id: variantId as string | null, // Ensure compatibility
        quantity: dto.quantity,
      },
    });
  }

  async updateItem(
    itemId: string,
    dto: UpdateCartItemDto,
    userId?: string,
    guestId?: string,
  ) {
    const cart = await this.getCart(userId, guestId);

    const item = await this.prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cart_id: cart.id,
      },
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    return this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: dto.quantity },
    });
  }

  async removeItem(itemId: string, userId?: string, guestId?: string) {
    const cart = await this.getCart(userId, guestId);

    const item = await this.prisma.cartItem.findFirst({
      where: {
        id: itemId,
        cart_id: cart.id,
      },
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    return this.prisma.cartItem.delete({
      where: { id: itemId },
    });
  }

  async mergeCart(userId: string, guestId: string) {
    // Find guest cart
    const guestCart = await this.prisma.cart.findUnique({
      where: { guest_id: guestId },
      include: { items: true },
    });

    if (!guestCart || guestCart.items.length === 0) {
      return this.getCart(userId);
    }

    // Find or create user cart
    const userCart = await this.getCart(userId);

    // Merge items
    for (const guestItem of guestCart.items) {
      const existingUserItem = await this.prisma.cartItem.findUnique({
        where: {
          cart_id_product_id_variant_id: {
            cart_id: userCart.id,
            product_id: guestItem.product_id,
            variant_id: guestItem.variant_id || '',
          },
        },
      });

      if (existingUserItem) {
        await this.prisma.cartItem.update({
          where: { id: existingUserItem.id },
          data: { quantity: existingUserItem.quantity + guestItem.quantity },
        });
      } else {
        await this.prisma.cartItem.create({
          data: {
            cart_id: userCart.id,
            product_id: guestItem.product_id,
            variant_id: guestItem.variant_id ?? null,
            quantity: guestItem.quantity,
          },
        });
      }
    }

    // Delete guest cart
    await this.prisma.cart.delete({
      where: { id: guestCart.id },
    });

    return this.getCart(userId);
  }
}
