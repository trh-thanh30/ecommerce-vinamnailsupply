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
import { startOfMonth, endOfMonth, differenceInDays, startOfDay, endOfDay } from 'date-fns';
import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';
import { useDashboardChart } from '../../../features/dashboard/hooks/use-dashboard';
import { DashboardChartResponse } from '../../../features/dashboard/api/dashboard.api';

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
    to: endOfMonth(new Date()),
  });
  const [rangeType, setRangeType] = useState<string>('month');

  // Calculate API parameters
  const { from, to, precision } = useMemo(() => {
    const fromDate = dateRange?.from || startOfMonth(new Date());
    const toDate = dateRange?.to || fromDate;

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

  const { data: chartResponse, isLoading } = useDashboardChart(from, to, precision);

  const handleRangeChange = (value: string) => {
    setRangeType(value);
    const now = new Date();
    if (value === 'day') {
      setDateRange({ from: startOfDay(now), to: endOfDay(now) });
    } else if (value === 'month') {
      setDateRange({ from: startOfMonth(now), to: endOfMonth(now) });
    } else if (value === 'year') {
      setDateRange({
        from: new Date(now.getFullYear(), 0, 1),
        to: new Date(now.getFullYear(), 11, 31),
      });
    }
  };

  const handleReset = () => {
    setRangeType('month');
    setDateRange({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) });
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
    <Card className="col-span-4 h-full flex flex-col border-muted/60 shadow-sm overflow-hidden">
      <CardHeader className="flex flex-col items-stretch border-b p-0 sm:flex-row bg-muted/5">
        <div className="flex flex-1 flex-col justify-center gap-1.5 px-6 py-5 sm:py-6">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">Financial Overview</CardTitle>
            <div className="flex items-center gap-2">
              <Select value={rangeType} onValueChange={handleRangeChange}>
                <SelectTrigger className="h-7 w-[120px] text-xs font-medium bg-background border-muted/60">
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
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <DatePickerWithRange
              date={dateRange}
              setDate={setDateRange}
              className="h-8 [&>button]:h-8 [&>button]:w-[260px] [&>button]:text-xs [&>button]:bg-background"
            />
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 hover:bg-muted"
              onClick={handleReset}
              title="Reset to default month"
            >
              <RotateCw className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          </div>
        </div>
        <div className="flex border-t sm:border-t-0 sm:border-l overflow-x-auto no-scrollbar">
          {Object.keys(chartConfig).map((key) => {
            const chart = key as keyof typeof chartConfig;
            const ConfigIcon = chartConfig[chart].icon;
            const isActive = activeChart === chart;

            return (
              <button
                key={chart}
                data-active={isActive}
                className={cn(
                  'flex flex-1 min-w-[124px] flex-col justify-center gap-0.5 border-r last:border-r-0 px-6 py-4 transition-all duration-200 items-center',
                  'data-[active=true]:bg-background data-[active=true]:shadow-[inset_0_-2px_0_0_var(--color-primary)]',
                  'hover:bg-muted/30',
                )}
                style={
                  {
                    '--color-primary': chartConfig[chart].color,
                  } as CSSProperties
                }
                onClick={() => setActiveChart(chart)}
              >
                <span className="text-[10px] text-muted-foreground/80 uppercase tracking-widest font-medium">
                  {chartConfig[chart].label}
                </span>
                <div className="flex items-center gap-1.5">
                  <ConfigIcon
                    className="h-3.5 w-3.5"
                    style={{ color: isActive ? chartConfig[chart].color : undefined }}
                  />
                  <span className="text-xl leading-none font-bold tabular-nums">
                    {totals[chart].toLocaleString()}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </CardHeader>
      <CardContent className="px-2 pb-6 pt-6 sm:px-6 flex-1">
        <ChartContainer config={chartConfig} className="aspect-auto h-[320px] w-full">
          <AreaChart accessibilityLayer data={chartPoints} margin={{ left: 0, right: 12, top: 10 }}>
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
