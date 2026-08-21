'use client';

import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Skeleton } from '@repo/ui/skeleton';
import {
  Banknote,
  CheckCircle2,
  Clock,
  Package,
  Settings2,
  ShoppingCart,
  Truck,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useOrderStats } from '../hooks/useOrders';

const ORDER_STATS_STORAGE_KEY = 'admin:orders:visible-stats';
const ORDER_STAT_KEYS = [
  'total',
  'revenue',
  'pending',
  'processing',
  'shipping',
  'delivered',
  'cancelled',
] as const;
const DEFAULT_VISIBLE_STATS: OrderStatKey[] = ['total', 'revenue', 'pending', 'processing'];

type OrderStatKey = (typeof ORDER_STAT_KEYS)[number];

function readVisibleStats(): OrderStatKey[] {
  try {
    const savedValue = window.localStorage.getItem(ORDER_STATS_STORAGE_KEY);
    if (!savedValue) return DEFAULT_VISIBLE_STATS;

    const parsedValue: unknown = JSON.parse(savedValue);
    if (!Array.isArray(parsedValue)) return DEFAULT_VISIBLE_STATS;

    const validKeys = [...new Set(parsedValue)].filter(
      (key): key is OrderStatKey =>
        typeof key === 'string' && ORDER_STAT_KEYS.includes(key as OrderStatKey),
    );

    return validKeys.length > 0 ? validKeys : DEFAULT_VISIBLE_STATS;
  } catch {
    return DEFAULT_VISIBLE_STATS;
  }
}

function saveVisibleStats(visibleStats: OrderStatKey[]) {
  try {
    window.localStorage.setItem(ORDER_STATS_STORAGE_KEY, JSON.stringify(visibleStats));
  } catch {
    // Browser privacy settings can disable local storage. The in-memory choice still works.
  }
}

export function OrderStats() {
  const { data: stats, isLoading } = useOrderStats();
  const [visibleStats, setVisibleStats] = useState<OrderStatKey[]>(DEFAULT_VISIBLE_STATS);

  useEffect(() => {
    setVisibleStats(readVisibleStats());
  }, []);

  const orderStats = useMemo(() => {
    return [
      {
        key: 'total' as const,
        title: 'Total Orders',
        value: stats?.total.toLocaleString() ?? '—',
        icon: ShoppingCart,
        description: 'Orders across all statuses',
        color: 'text-blue-600',
      },
      {
        key: 'revenue' as const,
        title: 'Total Revenue',
        value: stats?.total_revenue
          ? `£${(Math.round(Number(stats.total_revenue) * 100) / 100).toFixed(2)}`
          : '—',
        icon: Banknote,
        description: 'Combined order value',
        color: 'text-emerald-600',
      },
      {
        key: 'pending' as const,
        title: 'Pending',
        value: stats?.pending.toLocaleString() ?? '—',
        icon: Clock,
        description: 'Awaiting first action',
        color: 'text-amber-600',
      },
      {
        key: 'processing' as const,
        title: 'Processing',
        value: stats?.processing.toLocaleString() ?? '—',
        icon: Package,
        description: 'Currently being prepared',
        color: 'text-indigo-600',
      },
      {
        key: 'shipping' as const,
        title: 'Shipping',
        value: stats?.shipping.toLocaleString() ?? '—',
        icon: Truck,
        description: 'Out for delivery',
        color: 'text-purple-600',
      },
      {
        key: 'delivered' as const,
        title: 'Delivered',
        value: stats?.delivered.toLocaleString() ?? '—',
        icon: CheckCircle2,
        description: 'Successfully completed',
        color: 'text-emerald-600',
      },
      {
        key: 'cancelled' as const,
        title: 'Cancelled',
        value: stats?.cancelled.toLocaleString() ?? '—',
        icon: XCircle,
        description: 'Orders that were terminated',
        color: 'text-destructive',
      },
    ];
  }, [stats]);

  const displayedStats = orderStats.filter((stat) => visibleStats.includes(stat.key));

  const toggleStat = (key: OrderStatKey) => {
    setVisibleStats((currentStats) => {
      const isVisible = currentStats.includes(key);

      if (isVisible && currentStats.length === 1) {
        return currentStats;
      }

      const nextStats = isVisible
        ? currentStats.filter((currentKey) => currentKey !== key)
        : ORDER_STAT_KEYS.filter(
            (availableKey) => currentStats.includes(availableKey) || availableKey === key,
          );
      saveVisibleStats(nextStats);
      return nextStats;
    });
  };

  const resetVisibleStats = () => {
    setVisibleStats(DEFAULT_VISIBLE_STATS);
    try {
      window.localStorage.removeItem(ORDER_STATS_STORAGE_KEY);
    } catch {
      // Keep the default in memory when local storage is unavailable.
    }
  };

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center justify-end gap-2">
        <span className="text-xs text-muted-foreground">
          {visibleStats.length} of {ORDER_STAT_KEYS.length} stats shown
        </span>
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5">
              <Settings2 className="h-3.5 w-3.5" />
              Customize stats
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-3">
            <div className="mb-3">
              <p className="text-sm font-semibold">Visible order stats</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Choose the cards you want to see on this dashboard.
              </p>
            </div>

            <div className="space-y-1" role="group" aria-label="Visible order statistics">
              {orderStats.map((stat) => {
                const isVisible = visibleStats.includes(stat.key);

                return (
                  <label
                    key={stat.key}
                    className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors hover:bg-accent"
                  >
                    <Checkbox
                      checked={isVisible}
                      onCheckedChange={() => toggleStat(stat.key)}
                      aria-label={`Show ${stat.title}`}
                    />
                    <stat.icon className={`h-4 w-4 ${stat.color}`} />
                    <span className="font-medium">{stat.title}</span>
                  </label>
                );
              })}
            </div>

            <div className="mt-3 border-t pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-full"
                onClick={resetVisibleStats}
              >
                Reset to default
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: visibleStats.length }).map((_, index) => (
              <Card key={index} className="min-w-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-4 rounded-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="mb-1 h-7 w-16" />
                  <Skeleton className="h-3 w-32" />
                </CardContent>
              </Card>
            ))
          : displayedStats.map((stat) => (
              <Card key={stat.key} className="min-w-0 transition-shadow hover:shadow-md">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="min-w-0 truncate text-xs font-medium uppercase tracking-tight text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-xl font-bold">{stat.value}</div>
                  <p className="mt-1 line-clamp-1 text-[10px] text-muted-foreground">
                    {stat.description}
                  </p>
                </CardContent>
              </Card>
            ))}
      </div>
    </div>
  );
}
