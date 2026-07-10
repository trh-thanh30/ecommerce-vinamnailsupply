'use client';

import { useProductStats } from '@/app/features/products/hooks/use-products';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { Eye, Package, ShoppingCart, Star, TrendingUp } from 'lucide-react';

interface ProductStatsCardsProps {
  id: string;
}

export function ProductStatsCards({ id }: ProductStatsCardsProps) {
  const { data: stats, isLoading, error } = useProductStats(id);

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return null;
  }

  const items = [
    {
      title: 'Total Views',
      value: stats.view_count.toLocaleString(),
      icon: Eye,
      className: 'text-blue-600',
    },
    {
      title: 'Quantity Sold',
      value: stats.sold_count.toLocaleString(),
      icon: ShoppingCart,
      className: 'text-gray-900-600',
    },
    {
      title: 'Total Revenue',
      value: `£${(Math.round(Number(stats.total_revenue) * 100) / 100).toFixed(2)}`,
      icon: TrendingUp,
      className: 'text-indigo-600',
    },
    {
      title: 'Current Stock',
      value: stats.stock_level.toLocaleString(),
      icon: Package,
      className: stats.stock_level < 5 ? 'text-red-600' : 'text-amber-600',
    },
    {
      title: 'Avg. Rating',
      value: `${stats.avg_rating.toFixed(1)} (${stats.total_reviews})`,
      icon: Star,
      className: 'text-yellow-600',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <Card key={item.title} className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {item.title}
            </CardTitle>
            <item.icon className={`h-4 w-4 ${item.className}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{item.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
