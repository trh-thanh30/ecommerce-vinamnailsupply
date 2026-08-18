import {
  Address,
  fulfillment_method,
  order_refund_summary_status,
  order_status,
} from '@prisma/client';
import { summarizePayments, type PaymentSummaryInput } from '@repo/shared/core';
import { BadRequestError } from 'app/common/response';

type ShippingAddressInput = Pick<
  Address,
  | 'company'
  | 'email'
  | 'receiver_name'
  | 'first_name'
  | 'last_name'
  | 'phone'
  | 'address_line1'
  | 'address_line2'
  | 'city'
  | 'state'
  | 'postal_code'
  | 'country'
  | 'note'
>;

const ALLOWED_STATUS_TRANSITIONS: Partial<
  Record<order_status, order_status[]>
> = {
  [order_status.PENDING]: [order_status.CONFIRMED, order_status.CANCELLED],
  [order_status.CONFIRMED]: [
    order_status.PROCESSING,
    order_status.SHIPPING,
    order_status.CANCELLED,
  ],
  [order_status.PROCESSING]: [order_status.SHIPPING, order_status.CANCELLED],
  [order_status.SHIPPING]: [order_status.DELIVERED, order_status.CANCELLED],
  [order_status.DELIVERED]: [],
  [order_status.CANCELLED]: [],
  [order_status.PARTIALLY_REFUNDED]: [],
  [order_status.REFUNDED]: [],
};

export function buildShippingAddress(address: ShippingAddressInput) {
  return [
    address.company,
    address.address_line1,
    address.address_line2,
    address.city,
    address.state,
    address.postal_code,
    address.country,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .filter((part, index, parts) => parts.indexOf(part) === index)
    .join(', ');
}

export function buildStatusUpdateData(status: order_status) {
  const now = new Date();

  switch (status) {
    case order_status.CONFIRMED:
      return {
        status,
        confirmed_at: now,
      };
    case order_status.SHIPPING:
      return {
        status,
        shipped_at: now,
      };
    case order_status.DELIVERED:
      return {
        status,
        delivered_at: now,
      };
    default:
      return { status };
  }
}

export function assertCanUpdateOrderStatus(
  order: {
    status: order_status;
    refund_status?: order_refund_summary_status | null;
    fulfillment_method?: fulfillment_method;
    invoice_number?: string | null;
  },
  nextStatus: order_status,
) {
  if (nextStatus === order.status) {
    return;
  }

  if (
    order.refund_status === order_refund_summary_status.REFUNDED &&
    nextStatus !== order.status
  ) {
    throw new BadRequestError(
      'Fully refunded orders cannot change fulfillment status',
    );
  }

  if (nextStatus === order_status.CANCELLED && order.invoice_number) {
    throw new BadRequestError('Issued orders must use the refund lifecycle');
  }

  if (
    order.fulfillment_method === fulfillment_method.PICKUP &&
    nextStatus === order_status.SHIPPING
  ) {
    throw new BadRequestError('Pickup orders cannot move to Shipping');
  }

  if (
    order.fulfillment_method === fulfillment_method.PICKUP &&
    order.status === order_status.PROCESSING &&
    nextStatus === order_status.DELIVERED
  ) {
    return;
  }

  const allowedNextStatuses = ALLOWED_STATUS_TRANSITIONS[order.status] ?? [];

  if (!allowedNextStatuses.includes(nextStatus)) {
    throw new BadRequestError(
      `Cannot change order status from ${order.status} to ${nextStatus}`,
    );
  }
}

export function assertPaymentReadyForFulfillment(
  nextStatus: order_status,
  payments: PaymentSummaryInput[],
  orderTotal: unknown,
) {
  // Apply payment guard for any fulfillment final step:
  // - SHIPPING flow: PROCESSING → SHIPPING
  // - PICKUP flow:   PROCESSING → DELIVERED (skips SHIPPING)
  // - SHIPPING flow: SHIPPING → DELIVERED
  const isFulfillmentFinalStep =
    nextStatus === order_status.SHIPPING ||
    nextStatus === order_status.DELIVERED;

  if (!isFulfillmentFinalStep) {
    return;
  }

  const summary = summarizePayments(payments, orderTotal);

  if (summary.method === 'CASH_ON_DELIVERY') {
    return;
  }

  if (summary.status === 'PAID' || summary.status === 'PARTIALLY_REFUNDED') {
    return;
  }

  throw new BadRequestError(
    'Structured payments must equal the order total before the order can be fulfilled',
  );
}

export function emptyOrderStats() {
  return {
    total: 0,
    total_revenue: 0,
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipping: 0,
    delivered: 0,
    cancelled: 0,
    refunded: 0,
  };
}
