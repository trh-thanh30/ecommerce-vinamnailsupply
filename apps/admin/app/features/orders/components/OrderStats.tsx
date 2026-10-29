'use client';
import { StatCard, StatCardSkeleton } from '@/app/components/stat-card';

import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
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
      },
      {
        key: 'revenue' as const,
        title: 'Total Revenue',
        value: stats?.total_revenue
          ? `£${(Math.round(Number(stats.total_revenue) * 100) / 100).toFixed(2)}`
          : '—',
        icon: Banknote,
        description: 'Combined order value',
      },
      {
        key: 'pending' as const,
        title: 'Pending',
        value: stats?.pending.toLocaleString() ?? '—',
        icon: Clock,
        description: 'Awaiting first action',
      },
      {
        key: 'processing' as const,
        title: 'Processing',
        value: stats?.processing.toLocaleString() ?? '—',
        icon: Package,
        description: 'Currently being prepared',
      },
      {
        key: 'shipping' as const,
        title: 'Shipping',
        value: stats?.shipping.toLocaleString() ?? '—',
        icon: Truck,
        description: 'Out for delivery',
      },
      {
        key: 'delivered' as const,
        title: 'Delivered',
        value: stats?.delivered.toLocaleString() ?? '—',
        icon: CheckCircle2,
        description: 'Successfully completed',
      },
      {
        key: 'cancelled' as const,
        title: 'Cancelled',
        value: stats?.cancelled.toLocaleString() ?? '—',
        icon: XCircle,
        description: 'Orders that were terminated',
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
                    <stat.icon className="h-4 w-4 text-muted-foreground" />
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
              <StatCardSkeleton key={index} />
            ))
          : displayedStats.map((stat) => (
              <StatCard
                key={stat.key}
                title={stat.title}
                value={stat.value}
                icon={stat.icon}
                description={stat.description}
              />
            ))}
      </div>
    </div>
  );
}
