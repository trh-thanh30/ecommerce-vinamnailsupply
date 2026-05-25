import { useOrderRefundStats } from '@/app/features/orders/hooks/useOrders';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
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
        color: 'text-emerald-600',
      },
      {
        title: 'Active',
        value: stats?.active.toLocaleString() ?? '-',
        icon: RefreshCw,
        description: `${formatCurrency(stats?.active_amount)} pending or processing`,
        color: 'text-info',
      },
      {
        title: 'Pending',
        value: stats?.pending.toLocaleString() ?? '-',
        icon: Clock,
        description: 'Waiting to be sent to Stripe',
        color: 'text-amber-600',
      },
      {
        title: 'Manual Review',
        value: stats?.manual_review.toLocaleString() ?? '-',
        icon: AlertCircle,
        description: 'Offline refunds awaiting confirmation',
        color: 'text-warning',
      },
      {
        title: 'Completed',
        value: stats?.completed.toLocaleString() ?? '-',
        icon: CheckCircle2,
        description: `${formatCurrency(stats?.completed_amount)} completed`,
        color: 'text-success',
      },
      {
        title: 'Failed',
        value: stats?.failed.toLocaleString() ?? '-',
        icon: XCircle,
        description: `${formatCurrency(stats?.failed_amount)} needs attention`,
        color: 'text-error',
      },
    ],
    [stats],
  );

  if (isLoading) {
    return (
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index} className="min-w-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </CardHeader>
            <CardContent>
              <Skeleton className="mb-2 h-7 w-20" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
      {refundStats.map((stat) => (
        <Card key={stat.title} className="min-w-0 transition-shadow hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="min-w-0 truncate text-xs font-medium uppercase tracking-tight text-muted-foreground">
              {stat.title}
            </CardTitle>
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
          </CardHeader>
          <CardContent>
            <div className="truncate text-xl font-bold">{stat.value}</div>
            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{stat.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
