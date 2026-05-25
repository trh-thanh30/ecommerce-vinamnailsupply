import { type OrderStatus } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { cn } from '@repo/ui/lib/utils';

export const statusConfig: Record<
  string,
  {
    label: string;
    variant: 'success' | 'warning' | 'error' | 'secondary' | 'outline' | 'default' | 'info';
  }
> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  CONFIRMED: { label: 'Confirmed', variant: 'info' },
  PROCESSING: { label: 'Processing', variant: 'info' },
  SHIPPING: { label: 'Shipping', variant: 'info' },
  DELIVERED: { label: 'Delivered', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'error' },
  PARTIALLY_REFUNDED: { label: 'Partially Refunded', variant: 'secondary' },
  REFUNDED: { label: 'Refunded', variant: 'secondary' },
};

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const config = statusConfig[status] || {
    label: status,
    variant: 'secondary',
  };

  return (
    <Badge
      variant={config.variant}
      className={cn(
        'text-xs px-2 py-0.5 font-semibold uppercase tracking-widest border shadow-sm',
        className,
      )}
    >
      {config.label}
    </Badge>
  );
}
