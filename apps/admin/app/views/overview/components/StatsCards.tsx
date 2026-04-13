import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ArrowDownRight, ArrowUpRight, CreditCard, DollarSign, Package, Users } from 'lucide-react';
import { cn } from '@repo/ui/lib/utils';

const mockStats = [
  {
    title: 'Total Revenue',
    value: '$124,500.00',
    icon: DollarSign,
    trend: 'up',
    trendValue: '12.5%',
    trendLabel: 'vs last month',
  },
  {
    title: 'Total Orders',
    value: '1,240',
    icon: CreditCard,
    trend: 'up',
    trendValue: '8%',
    trendLabel: 'vs last month',
  },
  {
    title: 'Active Customers',
    value: '850',
    icon: Users,
    trend: 'up',
    trendValue: '15.2%',
    trendLabel: 'vs last month',
  },
  {
    title: 'Active Products',
    value: '573',
    icon: Package,
    trend: 'down',
    trendValue: '2.1%',
    trendLabel: 'vs last month',
  },
];

export function StatsCards() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {mockStats.map((stat) => {
        const isUp = stat.trend === 'up';
        return (
          <Card
            key={stat.title}
            className="hover:shadow-md transition-all duration-200 border-muted/60"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className="h-8 w-8 rounded-lg bg-muted/50 flex items-center justify-center">
                <stat.icon className="h-4 w-4 text-primary/80" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">{stat.value}</div>
              <div className="flex items-center gap-1.5 mt-2">
                <div
                  className={cn(
                    'flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                    isUp ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700',
                  )}
                >
                  {isUp ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {stat.trendValue}
                </div>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {stat.trendLabel}
                </span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
