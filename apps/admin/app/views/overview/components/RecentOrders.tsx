'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { Skeleton } from '@repo/ui/skeleton';
import { useRecentOrders } from '../../../features/dashboard/hooks/use-dashboard';
import { Badge } from '@repo/ui/badge';

const statusMap: Record<
  string,
  {
    label: string;
    variant: 'warning' | 'info' | 'success' | 'error' | 'secondary' | 'outline' | 'default';
  }
> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  CONFIRMED: { label: 'Confirmed', variant: 'info' },
  PROCESSING: { label: 'Processing', variant: 'info' },
  SHIPPING: { label: 'Shipping', variant: 'info' },
  DELIVERED: { label: 'Delivered', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'error' },
  REFUNDED: { label: 'Refunded', variant: 'secondary' },
};

export function RecentOrders() {
  const { data, isLoading } = useRecentOrders(5);
  const orders = data?.orders || [];

  return (
    <Card className="h-full border-muted/60 flex flex-col overflow-hidden">
      <CardHeader className="h-[84px] border-b bg-muted/10 flex flex-col justify-center">
        <CardTitle className="text-lg font-medium">Recent Orders</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="pl-6 h-9 text-xs uppercase font-bold tracking-wider w-[20%]">
                Order ID
              </TableHead>
              <TableHead className="h-9 text-xs uppercase font-bold tracking-wider w-[40%]">
                Customer
              </TableHead>
              <TableHead className="h-9 text-xs uppercase font-bold tracking-wider w-[20%]">
                Status
              </TableHead>
              <TableHead className="pr-6 h-9 text-right text-xs uppercase font-bold tracking-wider w-[20%]">
                Amount
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i} className="h-[72px]">
                  <TableCell className="pl-6 py-4">
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="flex flex-col gap-1">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-2 w-40" />
                    </div>
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-5 w-20" />
                  </TableCell>
                  <TableCell className="pr-6 py-4 text-right">
                    <Skeleton className="h-4 w-16 ml-auto" />
                  </TableCell>
                </TableRow>
              ))
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground text-sm">
                  No recent orders found.
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => {
                const status = statusMap[order.status] || {
                  label: order.status,
                  variant: 'outline',
                };
                return (
                  <TableRow
                    key={order.id}
                    className="h-[72px] group hover:bg-muted/10 transition-colors"
                  >
                    <TableCell className="pl-6 py-4">
                      <span className="font-mono text-xs font-semibold text-primary">
                        {order.id}
                      </span>
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold leading-none">{order.customer}</span>
                        <span className="text-[10px] font-medium text-muted-foreground mt-1">
                          {order.email}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-4">
                      <Badge
                        variant={status.variant}
                        className="text-[9px] px-1.5 py-0 font-bold uppercase tracking-wider"
                      >
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 py-4 text-right font-semibold">
                      <div className="flex justify-end gap-1.5 ml-auto font-mono text-sm tabular-nums font-bold">
                        <span className="text-muted-foreground">$</span>
                        <span>{order.amount.toLocaleString()}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
