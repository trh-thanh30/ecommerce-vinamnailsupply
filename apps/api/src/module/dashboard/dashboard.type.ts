export type DashboardPeriod = 'day' | 'week' | 'month' | 'year';
export type ChartPrecision = 'hour' | 'day' | 'month';
export type GroupedChartPoint = {
  date: string;
  revenue: number;
  orders: number;
  customers: number;
  products: number;
};
