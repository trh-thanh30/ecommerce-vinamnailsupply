'use client';

import { type Order, type PaymentMethod, type PaymentStatus } from '@repo/shared';
import { cn } from '@/lib/utils';

export const RETRY_PAYMENT_WINDOW_HOURS = 24;
const RETRY_PAYMENT_WINDOW_MS = RETRY_PAYMENT_WINDOW_HOURS * 60 * 60 * 1000;

export const getLatestPayment = (order: Order) =>
  order.payments?.find((payment) => payment.status !== 'DUPLICATE');

export const getRetryPaymentExpiresAt = (order: Order) => {
  const latestPayment = getLatestPayment(order);
  const anchor = latestPayment?.created_at ?? order.created_at;
  const anchorTime = new Date(anchor).getTime();

  if (Number.isNaN(anchorTime)) return null;

  return new Date(anchorTime + RETRY_PAYMENT_WINDOW_MS);
};

export const isRetryPaymentExpired = (order: Order) => {
  const expiresAt = getRetryPaymentExpiresAt(order);
  return expiresAt ? Date.now() > expiresAt.getTime() : true;
};

export const canRetryPayment = (order: Order) => {
  const latestPayment = getLatestPayment(order);
  return (
    order.status === 'PENDING' &&
    Boolean(latestPayment && latestPayment.payment_method !== 'CASH_ON_DELIVERY') &&
    !isRetryPaymentExpired(order)
  );
};

export const getPaymentMethodLabel = (method?: PaymentMethod | null) => {
  switch (method) {
    case 'STRIPE':
      return 'Card';
    case 'CARD':
      return 'Card';
    case 'CASH':
      return 'Cash';
    case 'CASH_ON_DELIVERY':
      return 'Cash on Delivery';
    case 'BANK_TRANSFER':
      return 'Bank Transfer';
    case 'PAYPAL':
      return 'PayPal';
    default:
      return 'Not set';
  }
};

export const getPaymentStatusLabel = (status?: PaymentStatus | null) => {
  switch (status) {
    case 'PAID':
      return 'Paid';
    case 'PENDING':
      return 'Pending';
    case 'FAILED':
      return 'Failed';
    case 'DUPLICATE':
      return 'Duplicate Payment';
    case 'PARTIALLY_REFUNDED':
      return 'Partially Refunded';
    case 'REFUNDED':
      return 'Refunded';
    default:
      return 'Not set';
  }
};

export const getPaymentStatusClassName = (status?: PaymentStatus | null) => {
  switch (status) {
    case 'PAID':
      return 'bg-green-50 text-green-600';
    case 'PENDING':
      return 'bg-amber-50 text-amber-600';
    case 'FAILED':
      return 'bg-red-50 text-red-600';
    case 'DUPLICATE':
      return 'bg-orange-50 text-orange-600';
    case 'PARTIALLY_REFUNDED':
      return 'bg-zinc-100 text-zinc-600';
    case 'REFUNDED':
      return 'bg-zinc-100 text-zinc-600';
    default:
      return 'bg-zinc-100 text-zinc-500';
  }
};

export function PaymentStatusBadge({ status }: { status?: PaymentStatus | null }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 whitespace-nowrap items-center rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider',
        getPaymentStatusClassName(status),
      )}
    >
      {getPaymentStatusLabel(status)}
    </span>
  );
}
