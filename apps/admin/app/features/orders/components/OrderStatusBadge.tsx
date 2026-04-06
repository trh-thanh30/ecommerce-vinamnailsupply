import { type OrderStatus } from '@repo/shared';
import { cn } from '@repo/ui/lib/utils';

export function getStatusBadgeClass(status: OrderStatus) {
  switch (status) {
    case 'PENDING':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'CONFIRMED':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'PROCESSING':
      return 'bg-indigo-100 text-indigo-700 border-indigo-200';
    case 'SHIPPING':
      return 'bg-purple-100 text-purple-700 border-purple-200';
    case 'DELIVERED':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    case 'CANCELLED':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'REFUNDED':
      return 'bg-gray-100 text-gray-700 border-gray-200';
    default:
      return 'bg-gray-100 text-gray-600 border-gray-200';
  }
}

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border uppercase tracking-wider',
        getStatusBadgeClass(status),
        className,
      )}
    >
      {status}
    </span>
  );
}
