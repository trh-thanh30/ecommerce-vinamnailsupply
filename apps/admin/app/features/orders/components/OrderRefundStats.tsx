import { useOrderRefundStats } from '@/app/features/orders/hooks/useOrders';
import { StatCard, StatCardSkeleton } from '@/app/components/stat-card';
import {
  AlertCircle,
  BanknoteArrowDown,
  CheckCircle2,
  Clock,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useMemo } from 'react';

const formatCurrency = (value?: number) =>
  typeof value === 'number'
    ? new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency: 'GBP',
      }).format(value)
    : '-';

export function OrderRefundStats() {
  const { data: stats, isLoading } = useOrderRefundStats();

  const refundStats = useMemo(
    () => [
      {
        title: 'Total Refunded',
        value: formatCurrency(stats?.total_amount),
        icon: BanknoteArrowDown,
        description: `${stats?.total.toLocaleString() ?? '-'} refund records`,
      },
      {
        title: 'Active',
        value: stats?.active.toLocaleString() ?? '-',
        icon: RefreshCw,
        description: `${formatCurrency(stats?.active_amount)} pending or processing`,
      },
      {
        title: 'Pending',
        value: stats?.pending.toLocaleString() ?? '-',
        icon: Clock,
        description: 'Waiting to be sent to Stripe',
      },
      {
        title: 'Manual Review',
        value: stats?.manual_review.toLocaleString() ?? '-',
        icon: AlertCircle,
        description: 'Offline refunds awaiting confirmation',
      },
      {
        title: 'Completed',
        value: stats?.completed.toLocaleString() ?? '-',
        icon: CheckCircle2,
        description: `${formatCurrency(stats?.completed_amount)} completed`,
      },
      {
        title: 'Failed',
        value: stats?.failed.toLocaleString() ?? '-',
        icon: XCircle,
        description: `${formatCurrency(stats?.failed_amount)} needs attention`,
      },
    ],
    [stats],
  );

  if (isLoading) {
    return (
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
      {refundStats.map((stat) => (
        <StatCard
          key={stat.title}
          title={stat.title}
          value={stat.value}
          icon={stat.icon}
          description={stat.description}
        />
      ))}
    </div>
  );
}
