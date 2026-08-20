import {
  order_item_refund_status,
  order_refund_status,
  order_refund_type,
  order_status,
  payment_method,
  payment_status,
  Prisma,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';

export type RefundableOrder = Prisma.OrderGetPayload<{
  include: {
    items: true;
    payments: { orderBy: { created_at: 'desc' } };
    refunds: true;
    customer: true;
    coupon_usages: true;
  };
}>;

export function assertRefundableOrder(order: RefundableOrder | null) {
  if (!order) {
    throw new NotFoundError('Order not found');
  }

  const latestPayment = order.payments[0];
  const activePayments = latestPayment?.group_ref
    ? order.payments.filter(
        (payment) => payment.group_ref === latestPayment.group_ref,
      )
    : latestPayment
      ? [latestPayment]
      : [];

  if (
    order.status !== order_status.CONFIRMED &&
    order.status !== order_status.PROCESSING &&
    order.status !== order_status.CANCELLED
  ) {
    throw new BadRequestError(
      'Only CONFIRMED, PROCESSING, or CANCELLED orders can be refunded',
    );
  }

  const payment = activePayments.find(
    (item) =>
      item.status === payment_status.PAID ||
      item.status === payment_status.PARTIALLY_REFUNDED,
  );

  if (!payment) {
    throw new BadRequestError('Order has not been paid');
  }

  const hasFullRefund = order.refunds.some(
    (refund) =>
      refund.refund_type === order_refund_type.FULL &&
      refund.status !== order_refund_status.FAILED,
  );

  if (hasFullRefund) {
    throw new BadRequestError('Order already has a full refund');
  }

  const activeRefundStatuses: order_refund_status[] = [
    order_refund_status.PENDING,
    order_refund_status.PROCESSING,
    order_refund_status.MANUAL_REVIEW,
  ];
  const hasActiveRefund = order.refunds.some((refund) =>
    activeRefundStatuses.includes(refund.status),
  );

  if (hasActiveRefund) {
    throw new BadRequestError('Order has a refund pending completion');
  }

  return payment;
}

export function assertAutomaticRefundSupported(payment: {
  payment_method: payment_method;
  transaction_id: string | null;
}) {
  if (payment.payment_method !== payment_method.STRIPE) {
    return false;
  }

  if (!payment.transaction_id?.startsWith('pi_')) {
    throw new BadRequestError('No Stripe payment intent found for this order');
  }

  return true;
}

export function assertRefundableItem(item: {
  id: string;
  quantity: number;
  refunded_qty: number;
  refund_status: order_item_refund_status;
}) {
  if (item.refund_status === order_item_refund_status.REFUNDED) {
    throw new BadRequestError('This order item has already been refunded');
  }

  const remainingQty = item.quantity - item.refunded_qty;
  if (remainingQty <= 0) {
    throw new BadRequestError(
      'This order item has no refundable quantity left',
    );
  }

  return remainingQty;
}
