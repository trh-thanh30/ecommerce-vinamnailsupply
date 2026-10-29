import { type Order, type PaymentSummaryMethod, type PaymentSummaryStatus } from '@repo/shared';
import { cn } from '@repo/ui/lib/utils';
import {
  Banknote,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock3,
  Copy,
  CreditCard,
  HelpCircle,
  Landmark,
  Layers,
  RotateCcw,
  Undo2,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/app/components/Badge';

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
  const statusIcons: Record<PaymentSummaryStatus, LucideIcon> = {
    PAID: CircleCheck,
    PENDING: Clock3,
    FAILED: CircleX,
    DUPLICATE: Copy,
    PARTIALLY_REFUNDED: Undo2,
    REFUNDED: RotateCcw,
    PARTIALLY_PAID: CircleDashed,
  };
  const variants: Record<PaymentSummaryStatus, 'success' | 'warning' | 'error' | 'secondary'> = {
    PAID: 'success',
    PENDING: 'warning',
    FAILED: 'error',
    DUPLICATE: 'warning',
    PARTIALLY_REFUNDED: 'secondary',
    REFUNDED: 'secondary',
    PARTIALLY_PAID: 'warning',
  };
  const Icon = (status && statusIcons[status]) || CircleAlert;

  return (
    <Badge
      variant={(status && variants[status]) || 'outline'}
      className={cn('w-fit self-start gap-1 whitespace-nowrap', className)}
    >
      <Icon aria-hidden="true" className="h-3 w-3 shrink-0" />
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
  const methodIcons: Record<NonNullable<PaymentSummaryMethod>, LucideIcon> = {
    STRIPE: CreditCard,
    CARD: CreditCard,
    CASH: Banknote,
    CASH_ON_DELIVERY: Banknote,
    BANK_TRANSFER: Landmark,
    PAYPAL: Wallet,
    MIXED: Layers,
  };

  const Icon = (method && methodIcons[method]) || HelpCircle;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap text-sm font-normal text-foreground/70',
        className,
      )}
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {getPaymentMethodLabel(method)}
    </span>
  );
}
