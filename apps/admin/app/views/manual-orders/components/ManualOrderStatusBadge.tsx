import type { ManualOrderStatus } from '@repo/shared';
import { Badge } from '@repo/ui/badge';

const statusLabels: Record<ManualOrderStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  VOID: 'Void',
};

const statusClasses: Record<ManualOrderStatus, string> = {
  DRAFT: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50',
  SUBMITTED: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-50',
  VOID: 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-50',
};

export function ManualOrderStatusBadge({ status }: { status: ManualOrderStatus }) {
  return (
    <Badge variant="outline" className={statusClasses[status]}>
      {statusLabels[status]}
    </Badge>
  );
}
