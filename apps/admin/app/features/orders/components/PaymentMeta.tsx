import { type Order, type PaymentSummaryMethod, type PaymentSummaryStatus } from '@repo/shared';
import { cn } from '@repo/ui/lib/utils';
import { Banknote, CreditCard, HelpCircle } from 'lucide-react';

export const getLatestPayment = (order: Order) =>
  order.payments?.find((payment) => payment.status !== 'DUPLICATE');

export const getPaymentMethodLabel = (method?: PaymentSummaryMethod) => {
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
    case 'MIXED':
      return 'Mixed';
    default:
      return 'Not set';
  }
};

import { Badge } from '@/app/components/Badge';

export const getPaymentStatusLabel = (status?: PaymentSummaryStatus | null) => {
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
    case 'PARTIALLY_PAID':
      return 'Partially Paid';
    default:
      return 'Not set';
  }
};

export function PaymentStatusBadge({
  status,
  className,
}: {
  status?: PaymentSummaryStatus | null;
  className?: string;
}) {
  const variantMap: Record<
    string,
    'success' | 'warning' | 'error' | 'secondary' | 'outline' | 'default'
  > = {
    PAID: 'success',
    PENDING: 'warning',
    FAILED: 'error',
    DUPLICATE: 'warning',
    PARTIALLY_REFUNDED: 'secondary',
    REFUNDED: 'secondary',
    PARTIALLY_PAID: 'warning',
  };

  const variant = (status && variantMap[status]) || 'outline';

  return (
    <Badge variant={variant} className={cn('w-fit self-start whitespace-nowrap', className)}>
      {getPaymentStatusLabel(status)}
    </Badge>
  );
}

export function PaymentMethodBadge({
  method,
  className,
}: {
  method?: PaymentSummaryMethod;
  className?: string;
}) {
  if (method === 'STRIPE' || method === 'CARD') {
    return (
      <Badge variant="pending" className={cn('gap-1 whitespace-nowrap', className)}>
        <CreditCard className="h-3 w-3 shrink-0" />
        Card
      </Badge>
    );
  }

  if (method === 'CASH_ON_DELIVERY' || method === 'CASH') {
    return (
      <Badge variant="warning" className={cn('gap-1 whitespace-nowrap', className)}>
        <Banknote className="h-3 w-3 shrink-0" />
        {method === 'CASH' ? 'Cash' : 'Cash on Delivery'}
      </Badge>
    );
  }

  if (method === 'BANK_TRANSFER') {
    return (
      <Badge variant="success" className={cn('gap-1 whitespace-nowrap', className)}>
        <Banknote className="h-3 w-3 shrink-0" />
        Bank Transfer
      </Badge>
    );
  }

  if (method === 'MIXED') {
    return (
      <Badge variant="accent" className={cn('gap-1 whitespace-nowrap', className)}>
        <CreditCard className="h-3 w-3 shrink-0" />
        Mixed
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className={cn('gap-1 whitespace-nowrap', className)}>
      <HelpCircle className="h-3 w-3 shrink-0" />
      Not set
    </Badge>
  );
}
