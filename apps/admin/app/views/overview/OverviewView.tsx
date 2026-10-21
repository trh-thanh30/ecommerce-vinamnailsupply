'use client';

import { LowStockAlerts } from './components/LowStockAlerts';
import { RecentOrders } from './components/RecentOrders';
import { RevenueChart } from './components/RevenueChart';
import { StatsCards } from './components/StatsCards';
import { TopSellingProducts } from './components/TopSellingProducts';

import { useDashboardStats } from '@/app/features/dashboard/hooks/use-dashboard';

export function OverviewView() {
  const { data: statsData, isLoading: isStatsLoading } = useDashboardStats('month');

  return (
    <div className="flex min-w-0 flex-col gap-4 overflow-x-hidden sm:gap-6">
      {/* Header section */}
      <div className="flex min-w-0 flex-col justify-between gap-4 border-b pb-4 sm:flex-row sm:items-end sm:pb-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard Overview</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back! Here&apos;s what&apos;s happening with your store this month.
          </p>
        </div>
        <p className="shrink-0 text-xs font-medium text-muted-foreground">This month</p>
      </div>

      {/* Stats row */}
      <StatsCards data={statsData?.stats} isLoading={isStatsLoading} />

      {/* Middle Grid: Main Data Visualization */}
      <div className="grid min-w-0 auto-rows-auto gap-4 md:auto-rows-fr md:grid-cols-2 lg:grid-cols-12">
        {/* Revenue Chart */}
        <div className="min-w-0 lg:col-span-8 h-full">
          <RevenueChart />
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
        <div className="rounded-md border border-dashed flex items-center justify-center bg-muted/20 min-h-30">
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <p className="text-sm font-medium italic">Advanced reporting coming soon...</p>
            <p className="text-xs">Individual product performance and customer segments.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
