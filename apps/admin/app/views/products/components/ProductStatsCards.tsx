'use client';

import { StatCard, StatCardSkeleton } from '@/app/components/stat-card';
import { useProductStats } from '@/app/features/products/hooks/use-products';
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
          <StatCardSkeleton key={i} />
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
    },
    {
      title: 'Quantity Sold',
      value: stats.sold_count.toLocaleString(),
      icon: ShoppingCart,
    },
    {
      title: 'Total Revenue',
      value: `£${(Math.round(Number(stats.total_revenue) * 100) / 100).toFixed(2)}`,
      icon: TrendingUp,
    },
    {
      title: 'Current Stock',
      value: stats.stock_level.toLocaleString(),
      icon: Package,
      tone: stats.stock_level < 5 ? ('warning' as const) : undefined,
    },
    {
      title: 'Avg. Rating',
      value: `${stats.avg_rating.toFixed(1)} (${stats.total_reviews})`,
      icon: Star,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <StatCard
          key={item.title}
          title={item.title}
          value={item.value}
          icon={item.icon}
          tone={item.tone}
        />
      ))}
    </div>
  );
}
