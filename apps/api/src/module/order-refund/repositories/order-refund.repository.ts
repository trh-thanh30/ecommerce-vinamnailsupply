import { Injectable } from '@nestjs/common';
import {
  inventory_action,
  loyalty_transaction_type,
  order_item_fulfillment_status,
  order_item_refund_status,
  order_refund_status,
  order_refund_summary_status,
  order_refund_type,
  order_status,
  payment_status,
  Prisma,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

@Injectable()
export class OrderRefundRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findRefundableOrder(orderCode: string) {
    return this.prisma.order.findUnique({
      where: { order_code: orderCode },
      include: {
        customer: true,
        coupon_usages: true,
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
        },
        refunds: {
          include: {
            items: true,
          },
        },
      },
    });
  }

  findOrderIdByCode(orderCode: string) {
    return this.prisma.order.findUnique({
      where: { order_code: orderCode },
      select: { id: true },
    });
  }

  findLastOrderRefundCode(prefix: string) {
    return this.prisma.orderRefund.findFirst({
      where: {
        order_refund_code: {
          startsWith: prefix,
        },
      },
      orderBy: {
        order_refund_code: 'desc',
      },
    });
  }

  listByOrderId(orderId: string) {
    return this.prisma.orderRefund.findMany({
      where: { order_id: orderId },
      orderBy: { created_at: 'desc' },
      include: {
        items: {
          include: {
            order_item: true,
          },
        },
        processor: {
          select: { id: true, email: true, full_name: true },
        },
      },
    });
  }

  listForCustomer(orderId: string, customerId: string) {
    return this.prisma.orderRefund.findMany({
      where: {
        order_id: orderId,
        order: {
          customer_id: customerId,
        },
      },
      orderBy: { created_at: 'desc' },
      include: {
        items: {
          include: {
            order_item: true,
          },
        },
      },
    });
  }

  async listAll(query: {
    page: number;
    limit: number;
    q?: string;
    status?: order_refund_status;
    refund_type?: order_refund_type;
    sort_by?: 'created_at' | 'refund_amount' | 'status' | 'refund_type';
    sort?: 'asc' | 'desc';
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(Math.max(1, Number(query.limit) || 10), 100);
    const where: Prisma.OrderRefundWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.refund_type) {
      where.refund_type = query.refund_type;
    }

    if (query.q?.trim()) {
      const q = query.q.trim();
      where.OR = [
        { order_refund_code: { contains: q, mode: 'insensitive' } },
        { reason: { contains: q, mode: 'insensitive' } },
        { stripe_refund_id: { contains: q, mode: 'insensitive' } },
        { order: { order_code: { contains: q, mode: 'insensitive' } } },
        { order: { invoice_number: { contains: q, mode: 'insensitive' } } },
        { order: { receiver_name: { contains: q, mode: 'insensitive' } } },
        { order: { receiver_phone: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const orderBy = {
      [query.sort_by ?? 'created_at']: query.sort ?? 'desc',
    };

    const [data, total] = await Promise.all([
      this.prisma.orderRefund.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
        include: this.refundInclude(),
      }),
      this.prisma.orderRefund.count({ where }),
    ]);

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  findById(refundId: string) {
    return this.prisma.orderRefund.findUnique({
      where: { id: refundId },
      include: this.refundInclude(),
    });
  }

  findByIdOrCode(refundIdOrCode: string) {
    const normalizedCode = refundIdOrCode.replace(/^#/, '');
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        normalizedCode,
      );

    return this.prisma.orderRefund.findUnique({
      where: isUuid
        ? { id: normalizedCode }
        : { order_refund_code: normalizedCode },
      include: this.refundInclude(),
    });
  }

  createFullRefund(
    tx: Prisma.TransactionClient,
    input: {
      orderId: string;
      orderRefundCode: string;
      paymentId: string;
      reason: string;
      refundAmount: Prisma.Decimal;
      stripeRefundId: string | null;
      processedBy?: string;
      notifyCustomer?: boolean;
      items: Array<{
        order_item_id: string;
        quantity: number;
        refund_amount: Prisma.Decimal;
        reason: string;
        return_to_inventory?: boolean;
        restock_quantity?: number;
      }>;
      status?: order_refund_status;
    },
  ) {
    // PROCESSING if Stripe already called (awaiting webhook), MANUAL_REVIEW if offline payment
    const status =
      input.status ??
      (input.stripeRefundId
        ? order_refund_status.PROCESSING
        : order_refund_status.MANUAL_REVIEW);

    return tx.orderRefund.create({
      data: {
        order_id: input.orderId,
        order_refund_code: input.orderRefundCode,
        payment_id: input.paymentId,
        refund_type: order_refund_type.FULL,
        reason: input.reason,
        refund_amount: input.refundAmount,
        stripe_refund_id: input.stripeRefundId,
        notify_customer: input.notifyCustomer ?? true,
        processed_by: input.processedBy,
        status,
        items: { create: input.items },
      },
    });
  }

  createPartialRefund(
    tx: Prisma.TransactionClient,
    input: {
      orderId: string;
      orderRefundCode: string;
      paymentId: string;
      reason: string;
      refundAmount: Prisma.Decimal;
      stripeRefundId: string | null;
      processedBy?: string;
      notifyCustomer?: boolean;
      items: Array<{
        order_item_id: string;
        quantity: number;
        refund_amount: Prisma.Decimal;
        reason: string;
        return_to_inventory?: boolean;
        restock_quantity?: number;
      }>;
      status?: order_refund_status;
    },
  ) {
    // PROCESSING if Stripe already called (awaiting webhook), MANUAL_REVIEW if offline payment
    const status =
      input.status ??
      (input.stripeRefundId
        ? order_refund_status.PROCESSING
        : order_refund_status.MANUAL_REVIEW);

    return tx.orderRefund.create({
      data: {
        order_id: input.orderId,
        order_refund_code: input.orderRefundCode,
        payment_id: input.paymentId,
        refund_type: order_refund_type.PARTIAL,
        reason: input.reason,
        refund_amount: input.refundAmount,
        stripe_refund_id: input.stripeRefundId,
        notify_customer: input.notifyCustomer ?? true,
        processed_by: input.processedBy,
        status,
        items: { create: input.items },
      },
    });
  }

  markOrderPartiallyRefunded(tx: Prisma.TransactionClient, orderId: string) {
    return tx.order.update({
      where: { id: orderId },
      data: { refund_status: order_refund_summary_status.PARTIALLY_REFUNDED },
    });
  }

  /**
   * Used by webhook (Stripe charge.refunded) or admin manual confirm
   * to move a PROCESSING / MANUAL_REVIEW refund to COMPLETED.
   */
  async completeRefund(
    tx: Prisma.TransactionClient,
    refundId: string,
    confirmedBy?: string,
  ) {
    return tx.orderRefund.update({
      where: { id: refundId },
      data: {
        status: order_refund_status.COMPLETED,
        ...(confirmedBy ? { processed_by: confirmedBy } : {}),
      },
    });
  }

  updateRefundStripeId(
    tx: Prisma.TransactionClient,
    refundId: string,
    stripeRefundId: string,
  ) {
    return tx.orderRefund.update({
      where: { id: refundId },
      data: {
        stripe_refund_id: stripeRefundId,
        status: order_refund_status.PROCESSING,
      },
    });
  }

  markRefundFailed(
    tx: Prisma.TransactionClient,
    refundId: string,
    failureReason: string,
  ) {
    return tx.orderRefund.update({
      where: { id: refundId },
      data: {
        status: order_refund_status.FAILED,
        failure_reason: failureReason,
      },
    });
  }

  markRefundPending(tx: Prisma.TransactionClient, refundId: string) {
    return tx.orderRefund.update({
      where: { id: refundId },
      data: {
        status: order_refund_status.PENDING,
        failure_reason: null,
      },
    });
  }

  findRefundByStripeId(stripeRefundId: string) {
    return this.prisma.orderRefund.findFirst({
      where: { stripe_refund_id: stripeRefundId },
      include: { order: { select: { id: true, refunds: true } } },
    });
  }

  findPendingRefundByOrderAndType(orderId: string, type: order_refund_type) {
    return this.prisma.orderRefund.findFirst({
      where: {
        order_id: orderId,
        refund_type: type,
        status: {
          in: [
            order_refund_status.PROCESSING,
            order_refund_status.MANUAL_REVIEW,
          ],
        },
      },
    });
  }

  markOrderFullyRefunded(
    tx: Prisma.TransactionClient,
    orderId: string,
    reason: string,
  ) {
    return tx.order.update({
      where: { id: orderId },
      data: {
        status: order_status.CANCELLED,
        refund_status: order_refund_summary_status.REFUNDED,
        cancel_reason: reason,
      },
    });
  }

  markPaymentRefunded(
    tx: Prisma.TransactionClient,
    input: {
      paymentId: string;
      gatewayRef: string | null;
      stripeRefund?: unknown;
    },
  ) {
    return tx.payment.update({
      where: { id: input.paymentId },
      data: {
        status: payment_status.REFUNDED,
        gateway_ref: input.gatewayRef,
        ...(input.stripeRefund
          ? {
              gateway_data: input.stripeRefund as Prisma.InputJsonValue,
            }
          : {}),
      },
    });
  }

  markPaymentPartiallyRefunded(
    tx: Prisma.TransactionClient,
    input: {
      paymentId: string;
      gatewayRef: string | null;
      stripeRefund?: unknown;
    },
  ) {
    return tx.payment.update({
      where: { id: input.paymentId },
      data: {
        status: payment_status.PARTIALLY_REFUNDED,
        gateway_ref: input.gatewayRef,
        ...(input.stripeRefund
          ? {
              gateway_data: input.stripeRefund as Prisma.InputJsonValue,
            }
          : {}),
      },
    });
  }

  markPaymentGroupRefunded(
    tx: Prisma.TransactionClient,
    groupRef: string,
    gatewayRef: string,
  ) {
    return tx.payment.updateMany({
      where: { group_ref: groupRef },
      data: {
        status: payment_status.REFUNDED,
        gateway_ref: gatewayRef,
      },
    });
  }

  markPaymentGroupPartiallyRefunded(
    tx: Prisma.TransactionClient,
    groupRef: string,
    gatewayRef: string,
  ) {
    return tx.payment.updateMany({
      where: { group_ref: groupRef },
      data: {
        status: payment_status.PARTIALLY_REFUNDED,
        gateway_ref: gatewayRef,
      },
    });
  }

  async markOrderItemRefunded(
    tx: Prisma.TransactionClient,
    orderItemId: string,
    quantity: number,
    refundAmount: Prisma.Decimal,
  ) {
    const currentItem = await tx.orderItem.findUnique({
      where: { id: orderItemId },
    });

    const nextRefundedAmount = new Prisma.Decimal(
      currentItem?.refunded_amount ?? 0,
    ).plus(refundAmount);

    const updatedItem = await tx.orderItem.update({
      where: { id: orderItemId },
      data: {
        refunded_qty: { increment: quantity },
        refunded_amount: nextRefundedAmount,
      },
    });

    const refundStatus =
      updatedItem.refunded_qty >= updatedItem.quantity
        ? order_item_refund_status.REFUNDED
        : updatedItem.refunded_qty > 0
          ? order_item_refund_status.PARTIALLY_REFUNDED
          : order_item_refund_status.NONE;
    const remainingFulfillableQty =
      updatedItem.quantity -
      updatedItem.refunded_qty -
      updatedItem.cancelled_qty;
    const fulfillmentStatus =
      remainingFulfillableQty <= 0
        ? order_item_fulfillment_status.CANCELLED
        : updatedItem.refunded_qty > 0 || updatedItem.cancelled_qty > 0
          ? order_item_fulfillment_status.PARTIALLY_CANCELLED
          : updatedItem.fulfillment_status;

    await tx.orderItem.update({
      where: { id: orderItemId },
      data: {
        refund_status: refundStatus,
        fulfillment_status: fulfillmentStatus,
      },
    });
  }

  async returnInventoryForItem(
    tx: Prisma.TransactionClient,
    orderId: string,
    item: { product_id: string | null; variant_id: string | null; id: string },
    quantity: number,
  ) {
    const inventory = await tx.inventory.findFirst({
      where: item.variant_id
        ? { variant_id: item.variant_id }
        : { product_id: item.product_id },
    });

    if (!inventory?.is_tracking) {
      return;
    }

    const hasExport = await tx.inventoryLog.findFirst({
      where: {
        inventory_id: inventory.id,
        ref_id: orderId,
        action: inventory_action.EXPORT,
      },
      select: { id: true },
    });

    if (!hasExport) {
      return;
    }

    const updated = await tx.inventory.update({
      where: { id: inventory.id },
      data: { quantity: { increment: quantity } },
    });

    if (updated.product_id) {
      await tx.product.update({
        where: { id: updated.product_id },
        data: { quantity: { increment: quantity } },
      });
    } else if (updated.variant_id) {
      await tx.productVariant.update({
        where: { id: updated.variant_id },
        data: { quantity: { increment: quantity } },
      });
    }

    await tx.inventoryLog.create({
      data: {
        inventory_id: inventory.id,
        action: inventory_action.RETURN,
        quantity,
        before_qty: inventory.quantity,
        after_qty: updated.quantity,
        note: `Refunded out-of-stock item ${item.id}`,
        ref_id: orderId,
      },
    });
  }

  async reverseCoupon(
    tx: Prisma.TransactionClient,
    order: { coupon_id: string | null; coupon_usages: Array<{ id: string }> },
  ) {
    if (!order.coupon_id || order.coupon_usages.length === 0) {
      return;
    }

    await tx.coupon.update({
      where: { id: order.coupon_id },
      data: { usage_count: { decrement: order.coupon_usages.length } },
    });
    await tx.couponUsage.deleteMany({
      where: { id: { in: order.coupon_usages.map((usage) => usage.id) } },
    });
  }

  async reverseLoyalty(
    tx: Prisma.TransactionClient,
    order: { id: string; customer_id: string | null },
  ) {
    if (!order.customer_id) {
      return;
    }
    const redeemLedger = await tx.loyaltyLedger.findFirst({
      where: {
        order_id: order.id,
        type: loyalty_transaction_type.REDEEM,
      },
    });

    if (!redeemLedger || redeemLedger.points >= 0) {
      return;
    }

    const existingReversal = await tx.loyaltyLedger.findFirst({
      where: {
        order_id: order.id,
        type: loyalty_transaction_type.REVERSAL,
        metadata: {
          path: ['source_ledger_id'],
          equals: redeemLedger.id,
        },
      },
    });

    if (existingReversal) {
      return;
    }

    const pointsToReturn = Math.abs(redeemLedger.points);
    await tx.loyaltyLedger.create({
      data: {
        customer_id: order.customer_id,
        order_id: order.id,
        type: loyalty_transaction_type.REVERSAL,
        points: pointsToReturn,
        monetary_value: redeemLedger.monetary_value,
        description: 'Reversed loyalty redemption after full refund',
        metadata: { source_ledger_id: redeemLedger.id },
      },
    });
    await tx.customer.update({
      where: { id: order.customer_id },
      data: { loyalty_points_balance: { increment: pointsToReturn } },
    });
  }

  private refundInclude() {
    return {
      order: {
        select: {
          id: true,
          order_code: true,
          invoice_number: true,
          status: true,
          refund_status: true,
          receiver_name: true,
          receiver_phone: true,
          total_amount: true,
          created_at: true,
        },
      },
      payment: true,
      items: {
        include: {
          order_item: true,
        },
      },
      processor: {
        select: { id: true, email: true, full_name: true },
      },
    };
  }
}
