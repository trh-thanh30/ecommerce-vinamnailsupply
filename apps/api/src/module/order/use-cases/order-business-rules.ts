import {
  Address,
  order_refund_summary_status,
  order_status,
} from '@prisma/client';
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
  },
  nextStatus: order_status,
) {
  if (
    order.refund_status === order_refund_summary_status.REFUNDED &&
    nextStatus !== order.status
  ) {
    throw new BadRequestError(
      'Fully refunded orders cannot change fulfillment status',
    );
  }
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
