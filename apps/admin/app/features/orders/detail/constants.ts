import type { OrderStatus } from '@repo/shared';
import type { OrderStatusAction } from './types';

export const NEXT_STATUS_ACTION: Partial<Record<OrderStatus, OrderStatusAction>> = {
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
