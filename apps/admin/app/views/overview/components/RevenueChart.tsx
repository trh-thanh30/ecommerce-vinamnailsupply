'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@repo/ui/chart';
import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';
import { useState, useMemo, CSSProperties } from 'react';
import { DateRange } from 'react-day-picker';
import { useMounted } from '@/app/hooks/use-mounted';
import { CartesianGrid, XAxis, YAxis, Area, AreaChart } from 'recharts';
import { cn } from '@repo/ui/lib/utils';
import { DollarSign, ShoppingBag, RotateCw, Users, Package } from 'lucide-react';
import { Button } from '@repo/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';

// --- Mock Data Generator ---
const generateHourlyData = (date: string) => {
  return Array.from({ length: 24 }).map((_, i) => ({
    date: `${date}T${i.toString().padStart(2, '0')}:00:00`,
    revenue: Math.floor(Math.random() * 500) + 100,
    orders: Math.floor(Math.random() * 5) + (i % 3),
    customers: 820 + Math.floor(i / 2),
    products: 560 + Math.floor(i / 8),
    isHourly: true,
  }));
};

const dailyData = [
  { date: '2026-04-01', revenue: 2220, orders: 15, customers: 820, products: 560 },
  { date: '2026-04-02', revenue: 970, orders: 18, customers: 822, products: 560 },
  { date: '2026-04-03', revenue: 1670, orders: 12, customers: 825, products: 562 },
  { date: '2026-04-04', revenue: 2420, orders: 26, customers: 830, products: 562 },
  { date: '2026-04-05', revenue: 3730, orders: 29, customers: 835, products: 565 },
  { date: '2026-04-06', revenue: 3010, orders: 34, customers: 840, products: 568 },
  { date: '2026-04-07', revenue: 2450, orders: 18, customers: 842, products: 570 },
  { date: '2026-04-08', revenue: 4090, orders: 32, customers: 845, products: 570 },
  { date: '2026-04-09', revenue: 590, orders: 11, customers: 846, products: 572 },
  { date: '2026-04-10', revenue: 2610, orders: 19, customers: 848, products: 573 },
  { date: '2026-04-11', revenue: 3270, orders: 35, customers: 850, products: 573 },
  { date: '2026-04-12', revenue: 2920, orders: 21, customers: 852, products: 574 },
  { date: '2026-04-13', revenue: 3420, orders: 38, customers: 855, products: 575 },
  { date: '2026-04-14', revenue: 1370, orders: 22, customers: 858, products: 575 },
  { date: '2026-04-15', revenue: 1200, orders: 17, customers: 860, products: 576 },
  { date: '2026-04-16', revenue: 2100, orders: 24, customers: 865, products: 578 },
  { date: '2026-04-17', revenue: 3300, orders: 30, customers: 870, products: 580 },
  { date: '2026-04-18', revenue: 2800, orders: 28, customers: 872, products: 580 },
  { date: '2026-04-19', revenue: 1950, orders: 18, customers: 875, products: 582 },
  { date: '2026-04-20', revenue: 4200, orders: 45, customers: 880, products: 585 },
  { date: '2026-04-21', revenue: 3100, orders: 32, customers: 885, products: 588 },
  { date: '2026-04-22', revenue: 1500, orders: 14, customers: 886, products: 590 },
  { date: '2026-04-23', revenue: 2700, orders: 26, customers: 890, products: 590 },
  { date: '2026-04-24', revenue: 3900, orders: 41, customers: 895, products: 592 },
  { date: '2026-04-25', revenue: 3150, orders: 33, customers: 900, products: 595 },
  { date: '2026-04-26', revenue: 2400, orders: 21, customers: 902, products: 598 },
  { date: '2026-04-27', revenue: 4500, orders: 52, customers: 910, products: 600 },
  { date: '2026-04-28', revenue: 1200, orders: 13, customers: 912, products: 602 },
  { date: '2026-04-29', revenue: 2900, orders: 31, customers: 915, products: 605 },
  { date: '2026-04-30', revenue: 4800, orders: 48, customers: 920, products: 610 },
];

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

  const defaultRange: DateRange = {
    from: new Date(2026, 3, 1),
    to: new Date(2026, 3, 30),
  };

  const [dateRange, setDateRange] = useState<DateRange | undefined>(defaultRange);
  const [rangeType, setRangeType] = useState<string>('month');

  const handleRangeChange = (value: string) => {
    setRangeType(value);
    const now = new Date(2026, 3, 12);
    if (value === 'day') {
      setDateRange({ from: now, to: now });
    } else if (value === 'month') {
      setDateRange(defaultRange);
    } else if (value === 'year') {
      setDateRange({
        from: new Date(2026, 0, 1),
        to: new Date(2026, 11, 31),
      });
    }
  };

  const handleReset = () => {
    setRangeType('month');
    setDateRange(defaultRange);
  };

  const filteredData = useMemo(() => {
    if (!dateRange?.from || !dateRange?.to) return dailyData;

    // Check if it's a single day
    const isSingleDay = dateRange.from.toDateString() === dateRange.to.toDateString();

    if (isSingleDay) {
      const templateDate = dateRange.from.toISOString().split('T')[0];
      return generateHourlyData(templateDate!);
    }

    return dailyData.filter((d) => {
      const date = new Date(d.date);
      return date >= dateRange.from! && date <= dateRange.to!;
    });
  }, [dateRange]);

  const totals = useMemo(
    () => ({
      revenue: filteredData.reduce((acc, curr) => acc + curr.revenue, 0),
      orders: filteredData.reduce((acc, curr) => acc + curr.orders, 0),
      customers: filteredData[filteredData.length - 1]?.customers || 0,
      products: filteredData[filteredData.length - 1]?.products || 0,
    }),
    [filteredData],
  );

  if (!mounted) return null;

  return (
    <Card className="col-span-4 h-full flex flex-col border-muted/60 shadow-sm overflow-hidden">
      <CardHeader className="flex flex-col items-stretch border-b p-0 sm:flex-row bg-muted/5">
        <div className="flex flex-1 flex-col justify-center gap-1.5 px-6 py-5 sm:py-6">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold">Financial Overview</CardTitle>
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
          <AreaChart
            accessibilityLayer
            data={filteredData}
            margin={{ left: 0, right: 12, top: 10 }}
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
                const date = new Date(value);
                const isHourly = typeof value === 'string' && value.includes('T');
                if (isHourly) {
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
                    const date = new Date(value);
                    const isHourly = typeof value === 'string' && value.includes('T');
                    return date.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      ...(isHourly && { hour: '2-digit', minute: '2-digit' }),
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
