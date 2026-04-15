import { type Order, type PaymentMethod, type PaymentStatus } from '@repo/shared';
import { cn } from '@repo/ui/lib/utils';

export const getLatestPayment = (order: Order) => order.payments?.[0];

export const getPaymentMethodLabel = (method?: PaymentMethod | null) => {
  switch (method) {
    case 'STRIPE':
      return 'Card';
    case 'CASH_ON_DELIVERY':
      return 'Cash on Delivery';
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
    case 'REFUNDED':
      return 'Refunded';
    default:
      return 'Not set';
  }
};

export function PaymentStatusBadge({
  status,
  className,
}: {
  status?: PaymentStatus | null;
  className?: string;
}) {
  const tone =
    status === 'PAID'
      ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
      : status === 'PENDING'
        ? 'bg-amber-100 text-amber-700 border-amber-200'
        : status === 'FAILED'
          ? 'bg-red-100 text-red-700 border-red-200'
          : status === 'REFUNDED'
            ? 'bg-zinc-100 text-zinc-700 border-zinc-200'
            : 'bg-zinc-100 text-zinc-500 border-zinc-200';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border uppercase tracking-wider',
        tone,
        className,
      )}
    >
      {getPaymentStatusLabel(status)}
    </span>
  );
}
