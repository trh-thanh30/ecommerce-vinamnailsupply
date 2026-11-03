'use client';

import { LowStockAlerts } from './components/LowStockAlerts';
import { RecentOrders } from './components/RecentOrders';
import { RevenueChart } from './components/RevenueChart';
import { StatsCards } from './components/StatsCards';
import { TopSellingProducts } from './components/TopSellingProducts';

import { useDashboardStats } from '@/app/features/dashboard/hooks/use-dashboard';
import { Button } from '@repo/ui/button';
import { Skeleton } from '@repo/ui/skeleton';
import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';

export function OverviewView() {
  const [period, setPeriod] = useState<'day' | 'month'>('month');
  const {
    data: statsData,
    isLoading: isStatsLoading,
    isFetching: isStatsFetching,
  } = useDashboardStats(period);

  return (
    <div className="flex min-w-0 flex-col gap-4 overflow-x-hidden sm:gap-6">
      {/* Header section */}
      <div className="flex min-w-0 flex-col justify-between gap-4 border-b pb-4 sm:flex-row sm:items-end sm:pb-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Dashboard Overview</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back! Here&apos;s what&apos;s happening with your store{' '}
            {period === 'day' ? 'today' : 'this month'}.
          </p>
        </div>
        <div
          role="group"
          aria-label="Dashboard period"
          className="flex shrink-0 self-end gap-1 sm:self-auto"
        >
          {(['day', 'month'] as const).map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={period === value ? 'default' : 'outline'}
              aria-pressed={period === value}
              aria-busy={isStatsFetching && period === value}
              disabled={isStatsFetching}
              onClick={() => setPeriod(value)}
            >
              {isStatsFetching && period === value ? (
                <LoaderCircle
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              {value === 'day' ? 'Today' : 'This month'}
            </Button>
          ))}
        </div>
      </div>

      {/* Stats row */}
      <StatsCards data={statsData?.stats} isLoading={isStatsLoading} />

      {/* Middle Grid: Main Data Visualization */}
      <div className="grid min-w-0 auto-rows-auto gap-4 md:auto-rows-fr md:grid-cols-2 lg:grid-cols-12">
        {/* Revenue Chart */}
        <div className="min-w-0 lg:col-span-8 h-full">
          {statsData?.range ? (
            <RevenueChart
              key={`${period}-${statsData.range.from}`}
              defaultPeriod={period}
              defaultRange={statsData.range}
            />
          ) : (
            <Skeleton className="h-96 w-full rounded-xl" />
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="min-w-0 lg:col-span-4 h-full">
          <LowStockAlerts />
        </div>
      </div>

      {/* Operational row: Recent Orders | Top Selling */}
      <div className="grid min-w-0 auto-rows-auto gap-4 md:auto-rows-fr md:grid-cols-2 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6 h-full">
          <RecentOrders />
        </div>
        <div className="min-w-0 lg:col-span-6 h-full">
          <TopSellingProducts />
        </div>
      </div>

      {/* Footer Placeholder for extra analytics */}
      <div className="mt-4 pt-6 border-t">
        <div className="rounded-md border border-dashed flex items-center justify-center bg-surface-subtle min-h-30">
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <p className="text-sm font-medium italic">Advanced reporting coming soon...</p>
            <p className="text-xs">Individual product performance and customer segments.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
