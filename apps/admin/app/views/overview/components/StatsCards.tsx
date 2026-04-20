import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ArrowDownRight, ArrowUpRight, CreditCard, DollarSign, Package, Users } from 'lucide-react';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import { DashboardStat } from '../../../features/dashboard/api/dashboard.api';

interface StatsCardsProps {
  data?: DashboardStat[];
  isLoading?: boolean;
}

import { LucideIcon } from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  'Total Revenue': DollarSign,
  'Total Orders': CreditCard,
  'New Customers': Users,
  'New Active Products': Package,
};

export function StatsCards({ data, isLoading }: StatsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="min-w-0 border-muted/60">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-4 w-40 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const stats = data || [];

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const isUp = stat.trend === 'up';
        const Icon = iconMap[stat.title] || Package;
        return (
          <Card
            key={stat.title}
            className="min-w-0 border-muted/60 transition-all duration-200 hover:shadow-md"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className="h-8 w-8 rounded-lg bg-muted/50 flex items-center justify-center">
                <Icon className="h-4 w-4 text-primary/80" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">
                {stat.title === 'Total Revenue'
                  ? `$${stat.value.toLocaleString()}`
                  : stat.value.toLocaleString()}
                <span className="text-sm font-normal text-muted-foreground ml-1">
                  {stat.suffix}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <div
                  className={cn(
                    'flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                    isUp ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700',
                  )}
                >
                  {isUp ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {stat.trendValue}
                </div>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {stat.trendLabel}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
