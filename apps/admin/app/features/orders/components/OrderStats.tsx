import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { Banknote, CheckCircle2, Clock, Package, ShoppingCart, Truck, XCircle } from 'lucide-react';
import { useMemo } from 'react';
import { useOrderStats } from '../hooks/useOrders';

export function OrderStats() {
  const { data: stats, isLoading } = useOrderStats();

  const orderStats = useMemo(() => {
    return [
      {
        title: 'Total Orders',
        value: stats?.total.toLocaleString() ?? '—',
        icon: ShoppingCart,
        description: 'Orders across all statuses',
        color: 'text-blue-600',
      },
      {
        title: 'Total Revenue',
        value: stats?.total_revenue
          ? `£${(Math.round(Number(stats.total_revenue) * 100) / 100).toFixed(2)}`
          : '—',
        icon: Banknote,
        description: 'Combined order value',
        color: 'text-emerald-600',
      },
      {
        title: 'Pending',
        value: stats?.pending.toLocaleString() ?? '—',
        icon: Clock,
        description: 'Awaiting first action',
        color: 'text-amber-600',
      },
      {
        title: 'Processing',
        value: stats?.processing.toLocaleString() ?? '—',
        icon: Package,
        description: 'Currently being prepared',
        color: 'text-indigo-600',
      },
      {
        title: 'Shipping',
        value: stats?.shipping.toLocaleString() ?? '—',
        icon: Truck,
        description: 'Out for delivery',
        color: 'text-purple-600',
      },
      {
        title: 'Delivered',
        value: stats?.delivered.toLocaleString() ?? '—',
        icon: CheckCircle2,
        description: 'Successfully completed',
        color: 'text-emerald-600',
      },
      {
        title: 'Cancelled',
        value: stats?.cancelled.toLocaleString() ?? '—',
        icon: XCircle,
        description: 'Orders that were terminated',
        color: 'text-destructive',
      },
    ];
  }, [stats]);

  if (isLoading) {
    return (
      <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 7 }).map((_, i) => (
          <Card key={i} className="min-w-0">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-7 w-16 mb-1" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2  lg:grid-cols-4">
      {orderStats.map((stat) => (
        <Card key={stat.title} className="min-w-0 transition-shadow hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="min-w-0 truncate text-xs font-medium uppercase tracking-tight text-muted-foreground">
              {stat.title}
            </CardTitle>
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{stat.value}</div>
            <p className="text-[10px] text-muted-foreground mt-1 line-clamp-1">
              {stat.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
