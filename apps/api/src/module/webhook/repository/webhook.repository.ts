import { Injectable } from '@nestjs/common';
import { Prisma, order_status, payment_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class WebhookRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findPaymentByTransaction(
    transactionId: string,
    client: DbClient = this.prisma,
  ) {
    return client.payment.findUnique({
      where: { transaction_id: transactionId },
    });
  }

  findPaymentById(paymentId: string, client: DbClient = this.prisma) {
    return client.payment.findUnique({
      where: { id: paymentId },
    });
  }

  findPaymentByCheckoutSessionId(
    checkoutSessionId: string,
    client: DbClient = this.prisma,
  ) {
    return client.payment.findUnique({
      where: { checkout_session_id: checkoutSessionId },
    });
  }

  findPaidPaymentForOrder(orderId: string, client: DbClient = this.prisma) {
    return client.payment.findFirst({
      where: {
        order_id: orderId,
        status: payment_status.PAID,
      },
      orderBy: {
        paid_at: 'asc',
      },
    });
  }

  upsertPaymentByTransaction(
    transactionId: string,
    create: Prisma.PaymentUncheckedCreateInput,
    update: Prisma.PaymentUncheckedUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.payment.upsert({
      where: { transaction_id: transactionId },
      create,
      update,
    });
  }

  updatePayment(
    id: string,
    data: Prisma.PaymentUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.payment.update({ where: { id }, data });
  }

  updateOrderStatus(
    orderId: string,
    status: order_status,
    client: DbClient = this.prisma,
  ) {
    return client.order.update({
      where: { id: orderId },
      data: { status },
    });
  }

  findOrderStatus(orderId: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { id: orderId },
      select: { status: true },
    });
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
      data: { status: order_status.CANCELLED, cancel_reason: reason },
    });

    const usages = await client.couponUsage.findMany({
      where: { order_id: orderId },
      select: { coupon_id: true },
    });

    await client.couponUsage.deleteMany({ where: { order_id: orderId } });

    for (const couponId of new Set(usages.map((usage) => usage.coupon_id))) {
      await client.coupon.updateMany({
        where: { id: couponId, usage_count: { gt: 0 } },
        data: { usage_count: { decrement: 1 } },
      });
    }
  }

  findOrderItems(orderId: string, client: DbClient = this.prisma) {
    return client.orderItem.findMany({
      where: { order_id: orderId },
    });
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
    return client.cart.findUnique({
      where: { customer_id: customerId },
    });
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
}
