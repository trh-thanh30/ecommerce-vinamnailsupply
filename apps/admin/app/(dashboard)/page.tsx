import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import {
  ArrowDownRight,
  ArrowUpRight,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';

const stats = [
  {
    title: 'Total Revenue',
    value: '$45,231.89',
    description: '+20.1% from last month',
    icon: TrendingUp,
    trend: 'up',
    trendValue: '12%',
  },
  {
    title: 'Customers',
    value: '+2350',
    description: '+180.1% from last month',
    icon: Users,
    trend: 'up',
    trendValue: '8.2%',
  },
  {
    title: 'Sales',
    value: '+12,234',
    description: '+19% from last month',
    icon: ShoppingCart,
    trend: 'up',
    trendValue: '11%',
  },
  {
    title: 'Active Products',
    value: '573',
    description: '+201 since last hour',
    icon: Package,
    trend: 'down',
    trendValue: '2%',
  },
];

export default function OverviewPage() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Dashboard Overview</h2>
        <p className="text-muted-foreground">
          Welcome back, here&apos;s what&apos;s happening with your store today.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="flex items-center gap-1 mt-1">
                {stat.trend === 'up' ? (
                  <ArrowUpRight className="h-3 w-3 text-gray-900-500" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 text-destructive" />
                )}
                <span
                  className={
                    stat.trend === 'up'
                      ? 'text-gray-900-500 text-xs font-medium'
                      : 'text-destructive text-xs font-medium'
                  }
                >
                  {stat.trendValue}
                </span>
                <span className="text-xs text-muted-foreground">vs last month</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Sales Revenue</CardTitle>
            <CardDescription>Visual representation of your sales performance.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-75 flex items-center justify-center bg-muted/20 rounded-md border border-dashed">
              <span className="text-muted-foreground text-sm italic">
                Charts will be integrated here
              </span>
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>You have 256 orders this month.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                    JD
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">John Doe</p>
                    <p className="text-xs text-muted-foreground">john.doe@example.com</p>
                  </div>
                  <div className="font-bold text-sm">+$250.00</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
