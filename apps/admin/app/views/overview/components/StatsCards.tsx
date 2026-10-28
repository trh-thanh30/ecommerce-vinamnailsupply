import { StatCard, StatCardSkeleton } from '@/app/components/stat-card';
import {
  ArrowDownRight,
  ArrowUpRight,
  CreditCard,
  PoundSterling,
  Package,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { formatCurrency } from '@repo/shared';
import { cn } from '@repo/ui/lib/utils';
import type { DashboardStat } from '../../../features/dashboard/api/dashboard.api';

interface StatsCardsProps {
  data?: DashboardStat[];
  isLoading?: boolean;
}

const iconMap: Record<string, LucideIcon> = {
  'Order value': PoundSterling,
  'Total Orders': CreditCard,
  'New Customers': Users,
  'New Active Products': Package,
};

export function StatsCards({ data, isLoading }: StatsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const stats = data || [];

  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const isUp = stat.trend === 'up';
        const isDown = stat.trend === 'down';
        const formatValue = (value: number) =>
          stat.title === 'Order value' ? formatCurrency(value) : value.toLocaleString('en-GB');
        const Icon = iconMap[stat.title] || Package;
        return (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={formatValue(stat.value)}
            icon={Icon}
            suffix={stat.suffix}
          >
            <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <div
                className={cn(
                  'inline-flex items-center gap-0.5 text-xs font-medium tabular-nums',
                  isUp
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : isDown
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-muted-foreground',
                )}
              >
                {isUp ? (
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                ) : isDown ? (
                  <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                ) : null}
                {stat.trendValue}
                {isUp || isDown ? (
                  <span className="sr-only">{isUp ? 'increase' : 'decrease'}</span>
                ) : null}
              </div>
              <span className="text-xs text-muted-foreground">{stat.trendLabel}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Previous: {formatValue(stat.previousValue)}
            </p>
          </StatCard>
        );
      })}
    </div>
  );
}
