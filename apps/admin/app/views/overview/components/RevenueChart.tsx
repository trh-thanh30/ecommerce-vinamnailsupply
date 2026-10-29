'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@repo/ui/chart';
import { useState, useMemo, useSyncExternalStore } from 'react';
import { DateRange } from 'react-day-picker';
import { useMounted } from '@/app/hooks/use-mounted';
import { CartesianGrid, XAxis, YAxis, Area, AreaChart } from 'recharts';
import { cn } from '@repo/ui/lib/utils';
import { PoundSterling, ShoppingBag, RotateCw, Users, Package, LoaderCircle } from 'lucide-react';
import { formatCurrency } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Skeleton } from '@repo/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { startOfMonth, differenceInDays, startOfDay, endOfDay } from 'date-fns';
import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';
import { useDashboardChart } from '../../../features/dashboard/hooks/use-dashboard';
import type { DashboardStatsResponse } from '../../../features/dashboard/api/dashboard.api';

const chartConfig = {
  revenue: {
    label: 'Order value',
    color: 'var(--chart-revenue)',
    icon: PoundSterling,
  },
  orders: {
    label: 'Orders',
    color: 'var(--chart-orders)',
    icon: ShoppingBag,
  },
  customers: {
    label: 'Customers',
    color: 'var(--chart-customers)',
    icon: Users,
  },
  products: {
    label: 'Products',
    color: 'var(--chart-products)',
    icon: Package,
  },
} satisfies ChartConfig;

const mobileChartQuery = '(max-width: 639px)';

function subscribeToMobileChart(onChange: () => void) {
  const mediaQuery = window.matchMedia(mobileChartQuery);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
}

const getMobileChartSnapshot = () => window.matchMedia(mobileChartQuery).matches;
const getServerMobileChartSnapshot = () => false;

export function RevenueChart({
  defaultPeriod = 'month',
  defaultRange,
}: {
  defaultPeriod?: 'day' | 'month';
  defaultRange?: DashboardStatsResponse['range'];
}) {
  const mounted = useMounted();
  const isMobile = useSyncExternalStore(
    subscribeToMobileChart,
    getMobileChartSnapshot,
    getServerMobileChartSnapshot,
  );
  const [activeChart, setActiveChart] = useState<keyof typeof chartConfig>('revenue');

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: defaultRange
      ? new Date(defaultRange.from)
      : defaultPeriod === 'day'
        ? startOfDay(new Date())
        : startOfMonth(new Date()),
    to: defaultRange ? new Date(defaultRange.to) : new Date(),
  });
  const [rangeType, setRangeType] = useState<string>(defaultPeriod);

  // Calculate API parameters
  const { from, to, precision } = useMemo(() => {
    const fromDate = dateRange?.from || startOfMonth(new Date());
    const toDate = dateRange?.to || new Date();

    const diff = differenceInDays(toDate, fromDate);
    let prec: 'hour' | 'day' | 'month' = 'day';
    if (diff <= 1) prec = 'hour';
    else if (diff <= 60) prec = 'day';
    else prec = 'month';

    return {
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
      precision: prec,
    };
  }, [dateRange]);

  const {
    data: chartResponse,
    isLoading: isChartLoading,
    isFetching: isChartFetching,
    isError: isChartError,
    refetch,
  } = useDashboardChart(from, to, precision);

  const handleRangeChange = (value: string) => {
    setRangeType(value);
    const now = new Date();
    if (value === 'day') {
      setDateRange({ from: startOfDay(now), to: endOfDay(now) });
    } else if (value === 'month') {
      setDateRange({ from: startOfMonth(now), to: now });
    } else if (value === 'year') {
      setDateRange({
        from: new Date(now.getFullYear(), 0, 1),
        to: new Date(now.getFullYear(), 11, 31),
      });
    }
  };

  const handleReset = () => {
    setRangeType(defaultPeriod);
    setDateRange({
      from: defaultRange
        ? new Date(defaultRange.from)
        : defaultPeriod === 'day'
          ? startOfDay(new Date())
          : startOfMonth(new Date()),
      to: defaultRange ? new Date(defaultRange.to) : new Date(),
    });
  };

  const chartPoints = chartResponse?.data || [];
  const totals = {
    revenue: chartResponse?.summary.totalRevenue || 0,
    orders: chartResponse?.summary.totalOrders || 0,
    customers: chartResponse?.summary.latestCustomerCount || 0,
    products: chartResponse?.summary.latestProductCount || 0,
  };

  if (!mounted) return null;

  return (
    <Card className="flex h-full min-w-0 flex-col overflow-hidden border-border/70 shadow-none">
      <CardHeader className="space-y-0 p-0 md:p-0">
        <div className="flex min-w-0 flex-col gap-3 border-b p-3 sm:gap-4 sm:p-5">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="min-w-0">
              <CardTitle className="text-lg font-semibold">Financial Overview</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Explore order value, orders, customers, and products for the selected range.
              </p>
            </div>

            <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-[120px_minmax(0,1fr)]">
              <Select value={rangeType} onValueChange={handleRangeChange}>
                <SelectTrigger className="h-9 w-full border-muted/60 bg-background text-xs font-medium">
                  <SelectValue placeholder="Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="day" className="text-xs">
                    Day view
                  </SelectItem>
                  <SelectItem value="month" className="text-xs">
                    Month view
                  </SelectItem>
                  <SelectItem value="year" className="text-xs">
                    Year view
                  </SelectItem>
                </SelectContent>
              </Select>

              <div className="flex min-w-0 items-center gap-2">
                <DatePickerWithRange
                  date={dateRange}
                  setDate={setDateRange}
                  className="h-9 min-w-0 flex-1 [&>button]:h-9 [&>button]:w-full [&>button]:min-w-0 [&>button]:justify-start [&>button]:truncate [&>button]:text-xs [&>button]:bg-background"
                  disabled={{ after: new Date() }}
                />
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0 hover:bg-muted"
                  onClick={handleReset}
                  title={defaultPeriod === 'day' ? 'Reset to today' : 'Reset to this month'}
                  aria-label={defaultPeriod === 'day' ? 'Reset to today' : 'Reset to this month'}
                >
                  <RotateCw className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Chart metric"
          className="flex min-w-0 flex-nowrap gap-1 overflow-x-auto overscroll-x-contain border-b p-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-4 lg:grid-cols-4"
        >
          {Object.keys(chartConfig).map((key) => {
            const chart = key as keyof typeof chartConfig;
            const ConfigIcon = chartConfig[chart].icon;
            const isActive = activeChart === chart;

            return (
              <button
                key={chart}
                type="button"
                data-active={isActive}
                aria-pressed={isActive}
                className={cn(
                  'inline-flex min-h-10 min-w-0 shrink-0 whitespace-nowrap cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors duration-200 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none sm:px-2',
                  isActive ? 'bg-muted text-foreground' : 'text-muted-foreground',
                )}
                onClick={() => setActiveChart(chart)}
              >
                <ConfigIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {chartConfig[chart].label}
              </button>
            );
          })}
        </div>
      </CardHeader>
      <CardContent className="min-w-0 flex-1 p-3 sm:p-5" aria-busy={isChartFetching}>
        <div className="mb-2 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 sm:mb-3 sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {chartConfig[activeChart].label}
            <span className="sr-only sm:not-sr-only"> · Selected range</span>
          </p>
          {isChartLoading ? (
            <Skeleton className="h-6 w-24 sm:h-7" />
          ) : (
            <p className="inline-flex items-center gap-2 text-base font-semibold tabular-nums sm:text-lg">
              {isChartFetching ? (
                <LoaderCircle
                  className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                  role="status"
                  aria-label="Updating chart"
                />
              ) : null}
              {chartResponse
                ? activeChart === 'revenue'
                  ? formatCurrency(totals[activeChart])
                  : totals[activeChart].toLocaleString('en-GB')
                : '—'}
            </p>
          )}
        </div>
        {isChartLoading ? (
          <div role="status" aria-label="Loading chart">
            <Skeleton className="h-[190px] w-full sm:h-[320px]" />
          </div>
        ) : isChartError && !chartResponse ? (
          <div
            className="flex h-[190px] flex-col items-center justify-center gap-3 text-sm text-muted-foreground sm:h-[320px]"
            role="alert"
          >
            <p>Unable to load chart data.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[190px] w-full sm:h-[320px]"
          >
            <AreaChart
              accessibilityLayer
              data={chartPoints}
              margin={
                isMobile
                  ? { left: 0, right: 4, top: 4, bottom: 0 }
                  : { left: 8, right: 16, top: 10, bottom: 4 }
              }
            >
              <defs>
                <linearGradient id="fillColor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartConfig[activeChart].color} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={chartConfig[activeChart].color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" strokeOpacity={0.1} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={isMobile ? 8 : 12}
                minTickGap={isMobile ? 48 : 32}
                interval={isMobile ? 'preserveStartEnd' : 'preserveEnd'}
                className="text-[10px] font-medium text-muted-foreground"
                tickFormatter={(value) => {
                  if (!value) return '';
                  const date = new Date(value.replace(' ', 'T')); // Handle "YYYY-MM-DD HH:00"
                  if (precision === 'hour') {
                    return (
                      date.toLocaleTimeString('en-US', { hour: '2-digit', hour12: false }) + ':00'
                    );
                  }
                  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={isMobile ? (activeChart === 'revenue' ? 64 : 40) : 76}
                tickMargin={isMobile ? 4 : 8}
                tickCount={isMobile ? 3 : 5}
                allowDecimals={activeChart === 'revenue'}
                className="text-[10px] font-medium text-muted-foreground"
                tickFormatter={(value) => {
                  if (activeChart === 'revenue') return formatCurrency(value);
                  return value >= 1000 ? (value / 1000).toFixed(1) + 'k' : value;
                }}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    className="w-[180px] shadow-xl border-muted/60"
                    nameKey={activeChart}
                    formatter={(value) => (
                      <div className="flex w-full items-center justify-between gap-3">
                        <span className="text-muted-foreground">
                          {chartConfig[activeChart].label}
                        </span>
                        <span className="font-medium tabular-nums">
                          {activeChart === 'revenue'
                            ? formatCurrency(Number(value))
                            : Number(value).toLocaleString('en-GB')}
                        </span>
                      </div>
                    )}
                    labelFormatter={(_value, payload) => {
                      const value = payload?.[0]?.payload?.date;
                      if (!value) return '';
                      const date = new Date(value.replace(' ', 'T'));
                      return date.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        ...(precision === 'hour' && { hour: '2-digit', minute: '2-digit' }),
                      });
                    }}
                  />
                }
              />
              <Area
                dataKey={activeChart}
                type="monotone"
                fill="url(#fillColor)"
                stroke={chartConfig[activeChart].color}
                strokeWidth={3}
                dot={false}
                activeDot={{
                  r: 5,
                  fill: chartConfig[activeChart].color,
                  stroke: 'white',
                  strokeWidth: 2,
                }}
                animationDuration={1000}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
