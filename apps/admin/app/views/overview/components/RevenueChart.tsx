'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@repo/ui/chart';
import { useState, useMemo, CSSProperties } from 'react';
import { DateRange } from 'react-day-picker';
import { useMounted } from '@/app/hooks/use-mounted';
import { CartesianGrid, XAxis, YAxis, Area, AreaChart } from 'recharts';
import { cn } from '@repo/ui/lib/utils';
import { DollarSign, ShoppingBag, RotateCw, Users, Package } from 'lucide-react';
import { Button } from '@repo/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { startOfMonth, differenceInDays, startOfDay, endOfDay } from 'date-fns';
import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';
import { useDashboardChart } from '../../../features/dashboard/hooks/use-dashboard';

const chartConfig = {
  revenue: {
    label: 'Revenue',
    color: 'var(--chart-revenue)',
    icon: DollarSign,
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

export function RevenueChart() {
  const mounted = useMounted();
  const [activeChart, setActiveChart] = useState<keyof typeof chartConfig>('revenue');

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: new Date(),
  });
  const [rangeType, setRangeType] = useState<string>('month');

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

  const { data: chartResponse } = useDashboardChart(from, to, precision);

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
    setRangeType('month');
    setDateRange({ from: startOfMonth(new Date()), to: new Date() });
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
    <Card className="col-span-4 flex h-full min-w-0 flex-col overflow-hidden border-muted/60 shadow-sm">
      <CardHeader className="bg-muted/5 p-0">
        <div className="flex min-w-0 flex-col gap-4 border-b px-4 py-5 sm:px-6 sm:py-6">
          <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0">
              <CardTitle className="text-lg font-semibold">Financial Overview</CardTitle>
              <p className="mt-2 text-sm text-muted-foreground">
                Compare revenue, orders, customers, and products in one place.
              </p>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-2 xl:w-[560px] xl:grid-cols-[120px_minmax(0,1fr)]">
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
                  title="Reset to default month"
                >
                  <RotateCw className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 border-b px-4 py-4 sm:grid-cols-2 sm:px-6 xl:grid-cols-4">
          {Object.keys(chartConfig).map((key) => {
            const chart = key as keyof typeof chartConfig;
            const ConfigIcon = chartConfig[chart].icon;
            const isActive = activeChart === chart;

            return (
              <button
                key={chart}
                data-active={isActive}
                className={cn(
                  'flex min-w-0 flex-col justify-center gap-1 rounded-2xl border px-4 py-4 text-left transition-all duration-200 sm:px-5',
                  'border-border/70 bg-background hover:border-border hover:bg-muted/20',
                  isActive && 'border-[var(--color-primary)] bg-background shadow-sm',
                )}
                style={
                  {
                    '--color-primary': chartConfig[chart].color,
                  } as CSSProperties
                }
                onClick={() => setActiveChart(chart)}
              >
                <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground/80">
                  {chartConfig[chart].label}
                </span>
                <div className="flex items-center gap-1.5">
                  <ConfigIcon
                    className="h-3.5 w-3.5"
                    style={{ color: isActive ? chartConfig[chart].color : undefined }}
                  />
                  <span className="truncate text-lg font-bold leading-none tabular-nums sm:text-xl">
                    {chart === 'revenue'
                      ? `$${totals[chart].toLocaleString()}`
                      : totals[chart].toLocaleString()}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </CardHeader>
      <CardContent className="flex-1 px-2 pb-4 pt-5 sm:px-6 sm:pb-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-[240px] w-full sm:h-[320px]">
          <AreaChart
            accessibilityLayer
            data={chartPoints}
            margin={{ left: 8, right: 16, top: 10, bottom: 4 }}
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
              tickMargin={12}
              minTickGap={32}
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
              width={48}
              tickMargin={8}
              allowDecimals={activeChart === 'revenue'}
              className="text-[10px] font-medium text-muted-foreground"
              tickFormatter={(value) => {
                if (activeChart === 'revenue')
                  return `$${value >= 1000 ? (value / 1000).toFixed(1) + 'k' : value}`;
                return value >= 1000 ? (value / 1000).toFixed(1) + 'k' : value;
              }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  className="w-[180px] shadow-xl border-muted/60"
                  nameKey={activeChart}
                  labelFormatter={(value) => {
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
      </CardContent>
    </Card>
  );
}
