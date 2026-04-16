import { ApiError } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';
import {
  dashboardApi,
  dashboardKeys,
  type DashboardStatsResponse,
  type DashboardChartResponse,
  type LowStockResponse,
  type RecentOrdersResponse,
  type TopProductsResponse,
  type ActivityLogResponse,
} from '../api/dashboard.api';

export function useDashboardStats(period: string) {
  return useQuery<DashboardStatsResponse, ApiError>({
    queryKey: dashboardKeys.stats(period),
    queryFn: () => dashboardApi.getStats(period),
  });
}

export function useDashboardChart(from: string, to: string, precision: string) {
  return useQuery<DashboardChartResponse, ApiError>({
    queryKey: dashboardKeys.chart(from, to, precision),
    queryFn: () => dashboardApi.getChartData(from, to, precision),
    enabled: Boolean(from && to),
  });
}

export function useLowStock(limit?: number) {
  return useQuery<LowStockResponse, ApiError>({
    queryKey: dashboardKeys.lowStock(limit),
    queryFn: () => dashboardApi.getLowStock(limit),
  });
}

export function useRecentOrders(limit?: number) {
  return useQuery<RecentOrdersResponse, ApiError>({
    queryKey: dashboardKeys.recentOrders(limit),
    queryFn: () => dashboardApi.getRecentOrders(limit),
  });
}

export function useTopProducts(sortBy: 'revenue' | 'sales', limit?: number) {
  return useQuery<TopProductsResponse, ApiError>({
    queryKey: dashboardKeys.topProducts(sortBy, limit),
    queryFn: () => dashboardApi.getTopProducts(sortBy, limit),
  });
}

export function useActivityLog(limit?: number) {
  return useQuery<ActivityLogResponse, ApiError>({
    queryKey: dashboardKeys.activityLog(limit),
    queryFn: () => dashboardApi.getActivityLog(limit),
  });
}
