import type { OrderRefundStatus, OrderRefundType } from '@repo/shared';
import { Badge } from '@/app/components/Badge';

const REFUND_STATUS_LABELS: Record<OrderRefundStatus, string> = {
  PENDING: 'Refund requested',
  PROCESSING: 'Refund processing',
  MANUAL_REVIEW: 'Awaiting manual confirmation',
  COMPLETED: 'Refund completed',
  FAILED: 'Refund failed',
};

export function getRefundStatusLabel(status?: OrderRefundStatus) {
  return status ? REFUND_STATUS_LABELS[status] : 'Unknown';
}

export function RefundStatusBadge({ status }: { status?: OrderRefundStatus }) {
  if (!status) return <Badge variant="outline">Unknown</Badge>;

  let variant: 'success' | 'error' | 'pending' | 'warning' | 'info' | 'outline' = 'outline';
  if (status === 'COMPLETED') variant = 'success';
  else if (status === 'FAILED') variant = 'error';
  else if (status === 'MANUAL_REVIEW') variant = 'warning';
  else if (status === 'PROCESSING') variant = 'info';
  else if (status === 'PENDING') variant = 'pending';

  return <Badge variant={variant}>{getRefundStatusLabel(status)}</Badge>;
}

export function RefundTypeBadge({ type }: { type?: OrderRefundType }) {
  if (!type) return <Badge variant="outline">Unknown</Badge>;

  const className =
    type === 'FULL'
      ? 'border-rose-100 bg-rose-50 text-rose-700 hover:bg-rose-50'
      : 'border-amber-100 bg-amber-50 text-amber-700 hover:bg-amber-50';

  return (
    <Badge variant="outline" className={className}>
      {type === 'FULL' ? 'Full Refund' : 'Partial Refund'}
    </Badge>
  );
}
