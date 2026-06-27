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

import { Badge } from '@repo/ui/badge';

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
    <Badge
      variant={variant}
      className={cn(
        'w-fit self-start whitespace-nowrap px-1.5 py-0 text-xs font-semibold uppercase tracking-wider border shadow-sm',
        className,
      )}
    >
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
      <span
        className={cn(
          'inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
          className,
        )}
      >
        <CreditCard className="h-3 w-3 shrink-0" />
        Card
      </span>
    );
  }

  if (method === 'CASH_ON_DELIVERY' || method === 'CASH') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
          className,
        )}
      >
        <Banknote className="h-3 w-3 shrink-0" />
        {method === 'CASH' ? 'Cash' : 'Cash on Delivery'}
      </span>
    );
  }

  if (method === 'BANK_TRANSFER') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
          className,
        )}
      >
        <Banknote className="h-3 w-3 shrink-0" />
        Bank Transfer
      </span>
    );
  }

  if (method === 'MIXED') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
          className,
        )}
      >
        <CreditCard className="h-3 w-3 shrink-0" />
        Mixed
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-border bg-muted/50 px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground',
        className,
      )}
    >
      <HelpCircle className="h-3 w-3 shrink-0" />
      Not set
    </span>
  );
}
