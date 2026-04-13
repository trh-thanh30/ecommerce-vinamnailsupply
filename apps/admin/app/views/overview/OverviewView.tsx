'use client';

import { AdminActivityLog } from './components/AdminActivityLog';
import { LowStockAlerts } from './components/LowStockAlerts';
import { RecentOrders } from './components/RecentOrders';
import { RevenueChart } from './components/RevenueChart';
import { StatsCards } from './components/StatsCards';
import { TopSellingProducts } from './components/TopSellingProducts';

export function OverviewView() {
  return (
    <div className="flex flex-col gap-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b pb-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back! Here&apos;s what&apos;s happening with your store today.
          </p>
        </div>
      </div>

      {/* Stats row */}
      <StatsCards />

      {/* Middle Grid: Main Data Visualization */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12 auto-rows-fr">
        {/* Revenue Chart */}
        <div className="lg:col-span-8 h-full">
          <RevenueChart />
        </div>

        {/* Low Stock Alerts */}
        <div className="lg:col-span-4 h-full">
          <LowStockAlerts />
        </div>
      </div>

      {/* Operational row: Recent Orders | Top Selling | Activity */}
      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-12 auto-rows-fr">
        <div className="lg:col-span-4 h-full">
          <RecentOrders />
        </div>
        <div className="lg:col-span-5 h-full">
          <TopSellingProducts />
        </div>
        <div className="lg:col-span-3 h-full">
          <AdminActivityLog />
        </div>
      </div>

      {/* Footer Placeholder for extra analytics */}
      <div className="mt-4 pt-6 border-t">
        <div className="rounded-md border border-dashed flex items-center justify-center bg-muted/20 min-h-[120px]">
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <p className="text-sm font-medium italic">Advanced reporting coming soon...</p>
            <p className="text-xs">Individual product performance and customer segments.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
