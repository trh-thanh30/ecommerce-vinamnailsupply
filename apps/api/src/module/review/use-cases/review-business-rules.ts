import { order_status } from '@prisma/client';

export function getReviewEligibility(orderItem: {
  review: { id: string } | null;
  order: { status: order_status };
}) {
  if (orderItem.order.status !== order_status.DELIVERED) {
    return { canReview: false, reason: 'ORDER_NOT_DELIVERED' } as const;
  }

  if (orderItem.review) {
    return { canReview: false, reason: 'ALREADY_REVIEWED' } as const;
  }

  return { canReview: true, mode: 'create' } as const;
}

export function isNewerOrderItem(
  nextOrderDate: Date,
  currentOrderDate?: Date | null,
) {
  return !currentOrderDate || nextOrderDate > currentOrderDate;
}
