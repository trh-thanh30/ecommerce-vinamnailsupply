import { http } from '@repo/shared';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface DashboardStat {
  title: string;
  value: number;
  trend: 'up' | 'down' | 'flat' | 'new';
  previousValue: number;
  trendValue: string;
  trendLabel: string;
  suffix: string;
}

export interface DashboardStatsResponse {
  period: string;
  range: {
    from: string;
    to: string;
    previousFrom: string;
    previousTo: string;
    timeZone: string;
  };
  stats: DashboardStat[];
}

export interface ChartPoint {
  date: string;
  revenue: number;
  orders: number;
  customers: number;
  products: number;
}

export interface DashboardChartResponse {
  range: {
    from: string;
    to: string;
    precision: 'hour' | 'day' | 'month';
  };
  data: ChartPoint[];
  summary: {
    totalRevenue: number;
    totalOrders: number;
    latestCustomerCount: number;
    latestProductCount: number;
  };
}

export interface LowStockProduct {
  name: string;
  sku: string | null;
  stock: number;
  minStock: number;
  status: 'OUT_OF_STOCK' | 'CRITICAL';
  image: string | null;
}

export interface LowStockResponse {
  products: LowStockProduct[];
}

export interface RecentOrder {
  id: string;
  customer: string;
  email: string;
  amount: number;
  status: string;
  date: string;
}

export interface RecentOrdersResponse {
  orders: RecentOrder[];
}

export interface TopProduct {
  productId: string;
  name: string;
  category: string;
  revenue: number;
  sales: number;
  image: string | null;
}

export interface TopProductsResponse {
  sortBy: 'revenue' | 'sales';
  products: TopProduct[];
}

export interface ActivityLogItem {
  admin: string;
  action: string;
  time: string;
  type: string;
  createdAt: string;
}

export interface ActivityLogResponse {
  activities: ActivityLogItem[];
}

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const dashboardKeys = {
  all: ['dashboard'] as const,
  stats: (period: string) => [...dashboardKeys.all, 'stats', period] as const,
  chart: (from: string, to: string, precision: string) =>
    [...dashboardKeys.all, 'chart', { from, to, precision }] as const,
  lowStock: (limit?: number) => [...dashboardKeys.all, 'low-stock', { limit }] as const,
  recentOrders: (limit?: number) => [...dashboardKeys.all, 'recent-orders', { limit }] as const,
  topProducts: (sortBy: string, limit?: number) =>
    [...dashboardKeys.all, 'top-products', { sortBy, limit }] as const,
  activityLog: (limit?: number) => [...dashboardKeys.all, 'activity-log', { limit }] as const,
};

// ─── API ──────────────────────────────────────────────────────────────────────

export const dashboardApi = {
  async getStats(period: string = 'month'): Promise<DashboardStatsResponse> {
    const { data } = await http.get<{ data: DashboardStatsResponse }>('/dashboard/stats', {
      params: { period },
    });
    return data.data;
  },

  async getChartData(
    from: string,
    to: string,
    precision: string = 'day',
  ): Promise<DashboardChartResponse> {
    const { data } = await http.get<{ data: DashboardChartResponse }>('/dashboard/chart', {
      params: { from, to, precision },
    });
    return data.data;
  },

  async getLowStock(limit?: number): Promise<LowStockResponse> {
    const { data } = await http.get<{ data: LowStockResponse }>('/dashboard/low-stock', {
      params: { limit },
    });
    return data.data;
  },

  async getRecentOrders(limit?: number): Promise<RecentOrdersResponse> {
    const { data } = await http.get<{ data: RecentOrdersResponse }>('/dashboard/recent-orders', {
      params: { limit },
    });
    return data.data;
  },

  async getTopProducts(
    sortBy: 'revenue' | 'sales' = 'revenue',
    limit?: number,
  ): Promise<TopProductsResponse> {
    const { data } = await http.get<{ data: TopProductsResponse }>('/dashboard/top-products', {
      params: { sortBy, limit },
    });
    return data.data;
  },

  async getActivityLog(limit?: number): Promise<ActivityLogResponse> {
    const { data } = await http.get<{ data: ActivityLogResponse }>('/dashboard/activity-log', {
      params: { limit },
    });
    return data.data;
  },
};
