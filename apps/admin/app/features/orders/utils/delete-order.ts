import type { OrderStatus, PaymentSummaryStatus } from '@repo/shared';

export function canPermanentlyDeleteOrder(
  orderStatus: OrderStatus,
  paymentStatus: PaymentSummaryStatus,
) {
  return orderStatus === 'CANCELLED' || paymentStatus === 'FAILED';
}
