import type { OrderRefundStatus, OrderRefundType } from '@repo/shared';
import { Badge } from '@repo/ui/badge';

export function RefundStatusBadge({ status }: { status?: OrderRefundStatus }) {
  if (!status) return <Badge variant="outline">Unknown</Badge>;

  let variant: 'success' | 'error' | 'pending' | 'warning' | 'info' | 'outline' = 'outline';
  if (status === 'COMPLETED') variant = 'success';
  else if (status === 'FAILED') variant = 'error';
  else if (status === 'MANUAL_REVIEW') variant = 'warning';
  else if (status === 'PROCESSING') variant = 'info';
  else if (status === 'PENDING') variant = 'pending';

  return <Badge variant={variant}>{status}</Badge>;
}

export function RefundTypeBadge({ type }: { type?: OrderRefundType }) {
  if (!type) return <Badge variant="outline">Unknown</Badge>;

  return <Badge variant={type === 'FULL' ? 'destructive' : 'warning'}>{type}</Badge>;
}
