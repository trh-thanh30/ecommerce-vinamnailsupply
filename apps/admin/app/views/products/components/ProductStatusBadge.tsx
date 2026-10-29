import { Badge } from '@/app/components/Badge';

const statusLabels: Record<string, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  DRAFT: 'Draft',
  PENDING: 'Pending',
};

export function ProductStatusBadge({ status }: { status: string }) {
  const variant =
    status === 'ACTIVE'
      ? 'success'
      : status === 'INACTIVE'
        ? 'warning'
        : status === 'DRAFT' || status === 'PENDING'
          ? 'pending'
          : 'secondary';
  return <Badge variant={variant}>{statusLabels[status] ?? status}</Badge>;
}
