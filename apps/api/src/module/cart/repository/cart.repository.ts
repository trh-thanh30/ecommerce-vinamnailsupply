import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

export type DbClient = Prisma.TransactionClient | PrismaService;

export const cartInclude = {
  items: {
    include: {
      product: { include: { inventory: true, tax_category: true } },
      variant: { include: { inventory: true } },
    },
  },
} satisfies Prisma.CartInclude;

export type CartWithItems = Prisma.CartGetPayload<{
  include: typeof cartInclude;
}>;

@Injectable()
export class CartRepository {
  constructor(private readonly prisma: PrismaService) {}

  client(tx?: Prisma.TransactionClient): DbClient {
    return tx || this.prisma;
  }

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findCustomerTier(customerId: string, client: DbClient = this.prisma) {
    return client.customer.findUnique({
      where: { id: customerId },
      select: { customer_tier: true },
    });
  }

  findCartByCustomerId(customerId: string, client: DbClient = this.prisma) {
    return client.cart.findFirst({
      where: { customer_id: customerId },
      include: cartInclude,
    });
  }

  createCart(customerId: string, client: DbClient = this.prisma) {
    return client.cart.create({
      data: { customer_id: customerId },
      include: cartInclude,
    });
  }

  findProductForCart(productId: string, client: DbClient = this.prisma) {
    return client.product.findUnique({
      where: { id: productId },
      include: {
        inventory: true,
        tax_category: true,
        variants: {
          where: { is_deleted: false },
          include: { inventory: true },
        },
      },
    });
  }

  findCartItem(params: {
    cartId: string;
    productId: string;
    variantId: string | null;
    client?: DbClient;
  }) {
    const { cartId, productId, variantId, client = this.prisma } = params;
    return client.cartItem.findFirst({
      where: {
        cart_id: cartId,
        product_id: productId,
        variant_id: variantId,
      },
    });
  }

  findCartItemById(
    itemId: string,
    cartId: string,
    client: DbClient = this.prisma,
  ) {
    return client.cartItem.findFirst({
      where: { id: itemId, cart_id: cartId },
      include: {
        product: { include: { inventory: true, tax_category: true } },
        variant: { include: { inventory: true } },
      },
    });
  }

  findCartItemRecord(
    itemId: string,
    cartId: string,
    client: DbClient = this.prisma,
  ) {
    return client.cartItem.findFirst({
      where: { id: itemId, cart_id: cartId },
    });
  }

  createCartItem(
    data: Prisma.CartItemUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.cartItem.create({
      data,
      include: { product: true, variant: true },
    });
  }

  updateCartItemQuantity(
    itemId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.cartItem.update({
      where: { id: itemId },
      data: { quantity },
      include: { product: true, variant: true },
    });
  }

  updateCartItem(
    itemId: string,
    data: Prisma.CartItemUncheckedUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.cartItem.update({
      where: { id: itemId },
      data,
    });
  }

  deleteCartItem(itemId: string, client: DbClient = this.prisma) {
    return client.cartItem.delete({ where: { id: itemId } });
  }

  deleteCartItemsByCartId(cartId: string, client: DbClient = this.prisma) {
    return client.cartItem.deleteMany({ where: { cart_id: cartId } });
  }

  deleteSelectedCartItems(
    cartId: string,
    selectedItemIds: string[],
    client: DbClient = this.prisma,
  ) {
    return client.cartItem.deleteMany({
      where: {
        id: { in: selectedItemIds },
        cart_id: cartId,
      },
    });
  }

  updateOrdersCustomer(
    guestCustomerId: string,
    userCustomerId: string,
    client: DbClient = this.prisma,
  ) {
    return client.order.updateMany({
      where: { customer_id: guestCustomerId },
      data: { customer_id: userCustomerId },
    });
  }

  updateAddressesCustomer(
    guestCustomerId: string,
    userCustomerId: string,
    client: DbClient = this.prisma,
  ) {
    return client.address.updateMany({
      where: { customer_id: guestCustomerId },
      data: { customer_id: userCustomerId },
    });
  }

  updateCouponUsagesCustomer(
    guestCustomerId: string,
    userCustomerId: string,
    client: DbClient = this.prisma,
  ) {
    return client.couponUsage.updateMany({
      where: { customer_id: guestCustomerId },
      data: { customer_id: userCustomerId },
    });
  }
}
