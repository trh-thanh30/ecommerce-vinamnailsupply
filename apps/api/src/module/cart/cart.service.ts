import { Injectable } from '@nestjs/common';
import { Prisma, customer_tier } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';
import { BadRequestError, NotFoundError } from 'app/common/response';
import {
  resolveEffectivePrice,
  resolvePrice,
} from 'app/common/helpers/price.util';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getCart(customerId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    const customerTier = await this.getCustomerTier(customerId, client);

    const cart = await client.cart.findFirst({
      where: { customer_id: customerId },
      include: {
        items: {
          include: {
            product: { include: { inventory: true } },
            variant: { include: { inventory: true } },
          },
        },
      },
    });

    if (!cart) {
      return this.createCart(customerId, client);
    }

    return this.attachResolvedPrices(cart, customerTier);
  }

  private async createCart(
    customerId: string,
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    return client.cart.create({
      data: {
        customer_id: customerId,
      },
      include: {
        items: {
          include: {
            product: { include: { inventory: true } },
            variant: { include: { inventory: true } },
          },
        },
      },
    });
  }

  async getCartWithTotals(customerId: string, tx?: Prisma.TransactionClient) {
    const cart = await this.getCart(customerId, tx);
    const customerTier = await this.getCustomerTier(
      customerId,
      tx || this.prisma,
    );

    const subtotal = cart.items.reduce((sum, item) => {
      const price = resolveEffectivePrice({
        variantPrice: item.variant?.price,
        variantWholesalePrice: item.variant?.wholesale_price,
        salePrice: item.product.sale_price,
        basePrice: item.product.base_price,
        wholesalePrice: item.product.wholesale_price,
        customerTier,
      });
      return sum + Number(price) * item.quantity;
    }, 0);

    return { cart, subtotal };
  }

  async getSelectedItemsWithTotals(
    customerId: string,
    selectedItemIds: string[],
    tx?: Prisma.TransactionClient,
  ) {
    // Check cart before reading selected items.
    const cart = await this.getCart(customerId, tx);
    const customerTier = await this.getCustomerTier(
      customerId,
      tx || this.prisma,
    );

    if (!cart || !cart.items.length) {
      throw new NotFoundError('Cart is empty');
    }

    // Validate: tất cả selectedItemIds phải thuộc cart này
    const cartItemIds = new Set(cart.items.map((i) => i.id));
    const invalidIds = selectedItemIds.filter((id) => !cartItemIds.has(id));

    if (invalidIds.length > 0) {
      throw new BadRequestError(`Cart is not valid: ${invalidIds.join(', ')}`);
    }

    // Filter chỉ lấy items được chọn
    const selectedItems = cart.items.filter((i) =>
      selectedItemIds.includes(i.id),
    );

    if (!selectedItems.length) {
      throw new NotFoundError('No items selected');
    }

    for (const item of selectedItems) {
      this.assertAvailableQuantity(item.variant ?? item.product, item.quantity);
    }

    // Tính subtotal chỉ từ selected items
    const subtotal = selectedItems.reduce((sum, item) => {
      const price = resolveEffectivePrice({
        variantPrice: item.variant?.price,
        variantWholesalePrice: item.variant?.wholesale_price,
        salePrice: item.product.sale_price,
        basePrice: item.product.base_price,
        wholesalePrice: item.product.wholesale_price,
        customerTier,
      });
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

  // Clear cart items without deleting the cart record.
  async clearCart(customerId: string, tx?: Prisma.TransactionClient) {
    const client = tx || this.prisma;
    const cart = await this.getCart(customerId, tx);

    return client.cartItem.deleteMany({
      where: { cart_id: cart.id },
    });
  }

  async addItem(dto: AddCartItemDto, customerId: string) {
    const cart = await this.getCart(customerId);

    // Guard against a missing cart after lookup.
    if (!cart?.id) {
      throw new NotFoundError('Cart is not found');
    }

    const product = await this.prisma.product.findUnique({
      where: { id: dto.product_id },
      include: {
        inventory: true,
        variants: {
          where: { is_deleted: false },
          include: { inventory: true },
        },
      },
    });

    if (!product) throw new NotFoundError('Product not found');

    const hasVariants = product.variants?.length > 0;
    let variantId: string | null = null;
    let selectedVariant: (typeof product.variants)[number] | null = null;

    if (hasVariants) {
      if (!dto.variant_id) {
        throw new BadRequestError(
          'Product has variants, please select a variant',
        );
      }
      const variant = product.variants.find((v) => v.id === dto.variant_id);
      if (!variant) throw new NotFoundError('Variant not found');

      // Reject inactive variants.
      if (!variant.is_active) {
        throw new BadRequestError('Variant is not active ');
      }

      variantId = variant.id;
      selectedVariant = variant;
    }

    const existingItem = await this.prisma.cartItem.findFirst({
      where: {
        cart_id: cart.id,
        product_id: product.id,
        variant_id: variantId,
      },
    });
    const requestedQuantity = (existingItem?.quantity ?? 0) + dto.quantity;
    this.assertAvailableQuantity(selectedVariant ?? product, requestedQuantity);

    if (existingItem) {
      return this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: requestedQuantity },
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

  async updateItem(itemId: string, dto: UpdateCartItemDto, customerId: string) {
    const cart = await this.getCart(customerId);

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart_id: cart.id },
      include: {
        product: { include: { inventory: true } },
        variant: { include: { inventory: true } },
      },
    });
    if (!item) throw new NotFoundError('Cart item not found');

    this.assertAvailableQuantity(item.variant ?? item.product, dto.quantity);

    return this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: dto.quantity },
    });
  }

  async removeItem(itemId: string, customerId: string) {
    const cart = await this.getCart(customerId);

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart_id: cart.id },
    });
    if (!item) throw new NotFoundError('Cart item not found');

    return this.prisma.cartItem.delete({ where: { id: itemId } });
  }

  async mergeCart(guestCustomerId: string, userCustomerId: string) {
    if (!guestCustomerId || guestCustomerId === userCustomerId) return;

    // 1. Merge Cart Items
    const [guestCart, userCart] = await Promise.all([
      this.getCart(guestCustomerId),
      this.getCart(userCustomerId),
    ]);

    if (guestCart.items.length) {
      for (const guestItem of guestCart.items) {
        const existingUserItem = userCart.items.find(
          (ui) =>
            ui.product_id === guestItem.product_id &&
            ui.variant_id === guestItem.variant_id,
        );

        if (existingUserItem) {
          // Update quantity in user cart
          await this.prisma.cartItem.update({
            where: { id: existingUserItem.id },
            data: { quantity: existingUserItem.quantity + guestItem.quantity },
          });
          // Delete from guest cart
          await this.prisma.cartItem.delete({ where: { id: guestItem.id } });
        } else {
          // Move item to user cart
          await this.prisma.cartItem.update({
            where: { id: guestItem.id },
            data: { cart_id: userCart.id },
          });
        }
      }
    }

    // 2. Update existing Orders and Addresses for complete migration
    await Promise.all([
      this.prisma.order.updateMany({
        where: { customer_id: guestCustomerId },
        data: { customer_id: userCustomerId },
      }),
      this.prisma.address.updateMany({
        where: { customer_id: guestCustomerId },
        data: { customer_id: userCustomerId },
      }),
      this.prisma.couponUsage.updateMany({
        where: { customer_id: guestCustomerId },
        data: { customer_id: userCustomerId },
      }),
    ]);
  }

  private async getCustomerTier(
    customerId: string,
    client: Prisma.TransactionClient | PrismaService,
  ) {
    const customer = await client.customer.findUnique({
      where: { id: customerId },
      select: { user: { select: { customer_tier: true } } },
    });

    return customer?.user?.customer_tier ?? customer_tier.MEMBER;
  }

  private attachResolvedPrices<
    T extends Prisma.CartGetPayload<{
      include: {
        items: {
          include: {
            product: { include: { inventory: true } };
            variant: { include: { inventory: true } };
          };
        };
      };
    }>,
  >(cart: T, customerTier: customer_tier) {
    return {
      ...cart,
      items: cart.items.map((item) => {
        const productPricing = resolvePrice({
          basePrice: item.product.base_price,
          salePrice: item.product.sale_price,
          wholesalePrice: item.product.wholesale_price,
          customerTier,
        });
        const variantPricing = item.variant
          ? resolvePrice({
              basePrice: item.product.base_price,
              salePrice: item.product.sale_price,
              wholesalePrice: item.product.wholesale_price,
              variantPrice: item.variant.price,
              variantWholesalePrice: item.variant.wholesale_price,
              customerTier,
            })
          : null;

        return {
          ...item,
          available_quantity: this.getAvailableQuantity(
            item.variant ?? item.product,
          ),
          product: {
            ...item.product,
            display_price: productPricing.display_price,
            display_compare_price: productPricing.display_compare_price,
            price_tier: productPricing.price_tier,
          },
          variant: item.variant
            ? {
                ...item.variant,
                display_price: variantPricing!.display_price,
                display_compare_price: variantPricing!.display_compare_price,
                price_tier: variantPricing!.price_tier,
              }
            : item.variant,
        };
      }),
    };
  }

  private assertAvailableQuantity(
    item: {
      quantity: number;
      inventory?: { quantity: number; reserved: number } | null;
    },
    requestedQuantity: number,
  ) {
    const availableQuantity = item.inventory
      ? item.inventory.quantity - item.inventory.reserved
      : item.quantity;

    if (requestedQuantity > availableQuantity) {
      throw new BadRequestError(
        `Only ${Math.max(0, availableQuantity)} item(s) available in stock`,
      );
    }
  }

  private getAvailableQuantity(item: {
    quantity: number;
    inventory?: { quantity: number; reserved: number } | null;
  }) {
    return item.inventory
      ? Math.max(0, item.inventory.quantity - item.inventory.reserved)
      : Math.max(0, item.quantity);
  }
}
