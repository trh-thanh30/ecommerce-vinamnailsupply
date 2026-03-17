import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';
import { BadRequestError, NotFoundError } from 'app/common/response';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getCart(
    userId?: string,
    guestId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    const orConditions: Prisma.CartWhereInput[] = [];
    if (userId) orConditions.push({ user_id: userId });
    if (guestId) orConditions.push({ guest_id: guestId });

    const cart = await client.cart.findFirst({
      where: {
        OR: orConditions.length > 0 ? orConditions : undefined,
      },
      include: {
        items: {
          include: { product: true, variant: true },
        },
      },
    });

    if (!cart) {
      // ✅ truyền client (có thể là tx) vào createCart
      return this.createCart(userId, guestId, client);
    }

    return cart;
  }

  // ✅ nhận client thay vì luôn dùng this.prisma
  private async createCart(
    userId?: string,
    guestId?: string,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    return client.cart.create({
      data: {
        user_id: userId ?? null,
        guest_id: userId ? null : (guestId ?? null),
      },
      include: {
        items: {
          include: { product: true, variant: true },
        },
      },
    });
  }

  async getCartWithTotals(
    userId?: string,
    guestId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const cart = await this.getCart(userId, guestId, tx);

    const subtotal = cart.items.reduce((sum, item) => {
      const price =
        item.variant?.price ??
        item.product.sale_price ??
        item.product.base_price;
      return sum + Number(price) * item.quantity;
    }, 0);

    return { cart, subtotal };
  }

  async getSelectedItemsWithTotals(
    userId: string,
    guestId: string | undefined,
    selectedItemIds: string[],
    tx?: Prisma.TransactionClient,
  ) {
    // ✅ check cart trước khi dùng
    const cart = await this.getCart(userId, guestId, tx);

    if (!cart || !cart.items.length) {
      throw new NotFoundError('Cart is empty');
    }

    // Validate: tất cả selectedItemIds phải thuộc cart này
    const cartItemIds = new Set(cart.items.map((i) => i.id));
    const invalidIds = selectedItemIds.filter((id) => !cartItemIds.has(id));

    if (invalidIds.length > 0) {
      throw new BadRequestError(
        `Cart item không hợp lệ: ${invalidIds.join(', ')}`,
      );
    }

    // Filter chỉ lấy items được chọn
    const selectedItems = cart.items.filter((i) =>
      selectedItemIds.includes(i.id),
    );

    if (!selectedItems.length) {
      throw new NotFoundError('No items selected');
    }

    // Tính subtotal chỉ từ selected items
    const subtotal = selectedItems.reduce((sum, item) => {
      const price =
        item.variant?.price ??
        item.product.sale_price ??
        item.product.base_price;
      return sum + Number(price) * item.quantity;
    }, 0);

    return { cart, selectedItems, subtotal };
  }

  async removeSelectedItems(
    cartId: string,
    selectedItemIds: string[],
    tx: Prisma.TransactionClient,
  ) {
    return tx.cartItem.deleteMany({
      where: {
        id: { in: selectedItemIds },
        cart_id: cartId,
      },
    });
  }

  // ✅ xoá items thay vì xoá cart record
  async clearCart(
    userId?: string,
    guestId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx || this.prisma;
    const cart = await this.getCart(userId, guestId, tx);

    return client.cartItem.deleteMany({
      where: { cart_id: cart.id },
    });
  }

  async addItem(dto: AddCartItemDto, userId?: string, guestId?: string) {
    // ✅ guard ngay đầu — không thể add item mà không có userId hoặc guestId
    if (!userId && !guestId) {
      throw new BadRequestException('userId hoặc guestId là bắt buộc');
    }

    const cart = await this.getCart(userId, guestId);

    // ✅ thêm guard sau getCart
    if (!cart?.id) {
      throw new Error('Không thể tạo hoặc tìm cart');
    }

    const product = await this.prisma.product.findUnique({
      where: { id: dto.product_id },
      include: { variants: true },
    });

    if (!product) throw new NotFoundException('Product not found');

    const hasVariants = product.variants?.length > 0;
    let variantId: string | null = null;

    if (hasVariants) {
      if (!dto.variant_id) {
        throw new BadRequestException(
          'Sản phẩm này có biến thể, vui lòng chọn biến thể.',
        );
      }
      const variant = product.variants.find((v) => v.id === dto.variant_id);
      if (!variant) throw new NotFoundException('Variant not found');

      // ✅ check variant có active không
      if (!variant.is_active) {
        throw new BadRequestException('Biến thể này hiện không còn bán');
      }

      variantId = variant.id;
    }

    const existingItem = await this.prisma.cartItem.findFirst({
      where: {
        cart_id: cart.id,
        product_id: product.id,
        variant_id: variantId,
      },
    });

    if (existingItem) {
      return this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + dto.quantity },
        include: { product: true, variant: true },
      });
    }

    return this.prisma.cartItem.create({
      data: {
        cart_id: cart.id,
        product_id: product.id,
        variant_id: variantId,
        quantity: dto.quantity,
      },
      include: { product: true, variant: true },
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
      where: { id: itemId, cart_id: cart.id },
    });
    if (!item) throw new NotFoundException('Cart item not found');

    return this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: dto.quantity },
    });
  }

  async removeItem(itemId: string, userId?: string, guestId?: string) {
    const cart = await this.getCart(userId, guestId);

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart_id: cart.id },
    });
    if (!item) throw new NotFoundException('Cart item not found');

    return this.prisma.cartItem.delete({ where: { id: itemId } });
  }

  async mergeCart(userId: string, guestId: string) {
    const guestCart = await this.prisma.cart.findUnique({
      where: { guest_id: guestId },
      include: { items: true },
    });

    if (!guestCart || !guestCart.items.length) {
      return this.getCart(userId);
    }

    const userCart = await this.getCart(userId);

    for (const guestItem of guestCart.items) {
      const existing = await this.prisma.cartItem.findFirst({
        where: {
          cart_id: userCart.id,
          product_id: guestItem.product_id,
          variant_id: guestItem.variant_id,
        },
      });

      if (existing) {
        await this.prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: existing.quantity + guestItem.quantity },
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

    await this.prisma.cart.delete({ where: { id: guestCart.id } });

    return this.getCart(userId);
  }
}
