import type { OrderStatus } from '@repo/shared';
import type { OrderStatusAction } from './types';

export const NEXT_STATUS_ACTION_SHIPPING: Partial<Record<OrderStatus, OrderStatusAction>> = {
  PENDING: {
    status: 'CONFIRMED',
    label: 'Confirm order',
    description: 'This confirms the order and keeps it ready for preparation.',
  },
  CONFIRMED: {
    status: 'PROCESSING',
    label: 'Prepare order',
    description: 'Move this order into preparation.',
  },
  PROCESSING: {
    status: 'SHIPPING',
    label: 'Push to shipping',
    description: 'Move this order to Shipping after checking items and customer information.',
  },
  SHIPPING: {
    status: 'DELIVERED',
    label: 'Mark delivered',
    description: 'Mark this order as delivered.',
  },
};

export const NEXT_STATUS_ACTION_PICKUP: Partial<Record<OrderStatus, OrderStatusAction>> = {
  PENDING: {
    status: 'CONFIRMED',
    label: 'Confirm order',
    description: 'This confirms the pickup order and keeps it ready for preparation.',
  },
  CONFIRMED: {
    status: 'PROCESSING',
    label: 'Prepare order',
    description: 'Move this order into preparation.',
  },
  PROCESSING: {
    status: 'DELIVERED',
    label: 'Mark as picked up',
    description: 'Mark this order as collected by the customer in store.',
  },
};

/**
 * Returns the next status action for a given order status and fulfillment method.
 * PICKUP orders skip SHIPPING and go directly PROCESSING → DELIVERED.
 */
export function getNextStatusAction(
  status: OrderStatus,
  fulfillmentMethod: 'SHIPPING' | 'PICKUP',
): OrderStatusAction | undefined {
  const map =
    fulfillmentMethod === 'PICKUP' ? NEXT_STATUS_ACTION_PICKUP : NEXT_STATUS_ACTION_SHIPPING;
  return map[status];
}

/** @deprecated Use getNextStatusAction(status, fulfillmentMethod) instead */
export const NEXT_STATUS_ACTION = NEXT_STATUS_ACTION_SHIPPING;
