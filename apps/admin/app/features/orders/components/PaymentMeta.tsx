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

import { Badge } from '@repo/ui/badge';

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
  const variantMap: Record<
    string,
    'success' | 'warning' | 'error' | 'secondary' | 'outline' | 'default'
  > = {
    PAID: 'success',
    PENDING: 'warning',
    FAILED: 'error',
    REFUNDED: 'secondary',
  };

  const variant = (status && variantMap[status]) || 'outline';

  return (
    <Badge
      variant={variant}
      className={cn(
        'text-xs px-1.5 py-0 font-semibold uppercase tracking-wider border shadow-sm w-fit',
        className,
      )}
    >
      {getPaymentStatusLabel(status)}
    </Badge>
  );
}
