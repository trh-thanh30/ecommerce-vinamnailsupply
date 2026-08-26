import { Injectable } from '@nestjs/common';
import { Prisma, order_status, payment_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class PaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findCustomerById(id: string, client: DbClient = this.prisma) {
    return client.customer.findUnique({
      where: { id },
      select: {
        id: true,
        user_id: true,
        email: true,
        phone: true,
        username: true,
        customer_tier: true,
      },
    });
  }

  updateCustomer(
    id: string,
    data: Prisma.CustomerUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.customer.update({ where: { id }, data });
  }

  findOrderForRetry(orderId: string, customerId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId, customer_id: customerId },
      include: {
        payments: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
    });
  }

  updateOrder(
    id: string,
    data: Prisma.OrderUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.order.update({ where: { id }, data });
  }

  async cancelUnpaidOrderAfterPaymentFailure(
    orderId: string,
    reason: string,
    client: Prisma.TransactionClient,
  ) {
    const order = await client.order.findUnique({
      where: { id: orderId },
      select: { status: true },
    });

    if (!order || order.status !== order_status.PENDING) {
      return;
    }

    await client.order.update({
      where: { id: orderId },
      data: {
        status: order_status.CANCELLED,
        cancel_reason: reason,
      },
    });

    const usages = await client.couponUsage.findMany({
      where: { order_id: orderId },
      select: { id: true, coupon_id: true },
    });

    if (usages.length === 0) {
      return;
    }

    await client.couponUsage.deleteMany({ where: { order_id: orderId } });

    for (const couponId of new Set(usages.map((usage) => usage.coupon_id))) {
      await client.coupon.updateMany({
        where: { id: couponId, usage_count: { gt: 0 } },
        data: { usage_count: { decrement: 1 } },
      });
    }
  }

  createPayment(
    data: Prisma.PaymentUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.payment.create({ data });
  }

  findPaymentById(id: string) {
    return this.prisma.payment.findUnique({ where: { id } });
  }

  deleteCartItemsByIds(ids: string[], client: DbClient = this.prisma) {
    if (ids.length === 0) {
      return Promise.resolve({ count: 0 });
    }

    return client.cartItem.deleteMany({ where: { id: { in: ids } } });
  }

  findOrderItems(orderId: string, client: DbClient = this.prisma) {
    return client.orderItem.findMany({ where: { order_id: orderId } });
  }

  findInventoryForOrderItem(
    item: { product_id: string | null; variant_id: string | null },
    client: DbClient = this.prisma,
  ) {
    return client.inventory.findFirst({
      where: item.variant_id
        ? { variant_id: item.variant_id }
        : { product_id: item.product_id },
    });
  }

  findCartByCustomer(customerId: string, client: DbClient = this.prisma) {
    return client.cart.findUnique({ where: { customer_id: customerId } });
  }

  deleteCartItemByProduct(
    cartId: string,
    item: { product_id: string | null; variant_id: string | null },
    client: DbClient = this.prisma,
  ) {
    if (!item.product_id) {
      return Promise.resolve({ count: 0 });
    }

    return client.cartItem.deleteMany({
      where: {
        cart_id: cartId,
        product_id: item.product_id,
        variant_id: item.variant_id,
      },
    });
  }

  async maybeIncrementSoldCountForCompletedOrder(
    orderId: string,
    client: DbClient = this.prisma,
  ) {
    const order = await client.order.findUnique({
      where: { id: orderId },
      select: {
        status: true,
        items: {
          select: {
            product_id: true,
            combo_id: true,
            quantity: true,
          },
        },
        payments: {
          where: { status: payment_status.PAID },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (
      !order ||
      order.status !== order_status.DELIVERED ||
      order.payments.length === 0
    ) {
      return;
    }

    for (const item of order.items) {
      if (item.product_id) {
        await client.product.update({
          where: { id: item.product_id },
          data: { sold_count: { increment: item.quantity } },
        });
      }

      if (item.combo_id) {
        await client.combo.update({
          where: { id: item.combo_id },
          data: { sold_count: { increment: item.quantity } },
        });
      }
    }
  }
}
