'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { useRecentOrders } from '../../../features/dashboard/hooks/use-dashboard';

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
  PARTIALLY_REFUNDED: { label: 'Partially Refunded', variant: 'secondary' },
  REFUNDED: { label: 'Refunded', variant: 'secondary' },
};

function formatOrderDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function RecentOrders() {
  const { data, isLoading } = useRecentOrders(5);
  const orders = data?.orders || [];

  return (
    <Card className="flex h-full min-w-0 flex-col overflow-hidden border-muted/60 shadow-sm">
      <CardHeader className="flex flex-col gap-2 border-b bg-muted/10 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div>
          <CardTitle className="text-lg font-semibold">Recent Orders</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">Monitor the latest order activity.</p>
        </div>
        <Button asChild variant="ghost" size="sm" className="w-fit">
          <Link href="/orders">
            Orders
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="min-w-0 flex-1 overflow-x-hidden p-3 sm:p-0">
        {isLoading ? (
          <div className="space-y-2 sm:p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border/70 p-4 sm:border-0 sm:p-0">
                <div className="space-y-3 sm:hidden">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-36" />
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                </div>
                <div className="hidden sm:grid sm:grid-cols-[1fr_1.4fr_0.9fr_0.8fr] sm:items-center sm:gap-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="ml-auto h-4 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="flex h-full min-h-40 items-center justify-center text-center text-sm text-muted-foreground">
            No recent orders found.
          </div>
        ) : (
          <>
            <div className="space-y-2 sm:hidden">
              {orders.map((order) => {
                const status = statusMap[order.status] ?? {
                  label: order.status,
                  variant: 'outline' as const,
                };
                return (
                  <Link
                    key={order.id}
                    href={`/orders/${order.id}`}
                    className="block min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background p-3 transition-colors hover:bg-muted/20"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                          {order.id}
                        </p>
                        <p className="mt-2 truncate text-sm font-semibold">{order.customer}</p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">{order.email}</p>
                      </div>
                      <Badge
                        variant={status.variant}
                        className="shrink-0 px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
                      >
                        {status.label}
                      </Badge>
                    </div>
                    <div className="mt-3 flex min-w-0 items-end justify-between gap-3">
                      <p className="truncate text-xs text-muted-foreground">
                        {formatOrderDate(order.date)}
                      </p>
                      <p className="shrink-0 font-mono text-sm font-bold">
                        ${order.amount.toLocaleString()}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="h-10 w-[20%] pl-6 text-xs font-bold uppercase tracking-wider">
                      Order
                    </TableHead>
                    <TableHead className="h-10 w-[38%] text-xs font-bold uppercase tracking-wider">
                      Customer
                    </TableHead>
                    <TableHead className="h-10 w-[22%] text-xs font-bold uppercase tracking-wider">
                      Status
                    </TableHead>
                    <TableHead className="h-10 w-[20%] pr-6 text-right text-xs font-bold uppercase tracking-wider">
                      Amount
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const status = statusMap[order.status] ?? {
                      label: order.status,
                      variant: 'outline' as const,
                    };
                    return (
                      <TableRow key={order.id} className="transition-colors hover:bg-muted/20">
                        <TableCell className="pl-6 py-4 align-top">
                          <Link href={`/orders/${order.id}`} className="block">
                            <div className="flex flex-col">
                              <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                                {order.id}
                              </span>
                              <span className="mt-1 text-[11px] text-muted-foreground">
                                {formatOrderDate(order.date)}
                              </span>
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold">{order.customer}</span>
                            <span className="mt-1 text-xs text-muted-foreground">
                              {order.email}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <Badge
                            variant={status.variant}
                            className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
                          >
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="pr-6 py-4 text-right">
                          <span className="font-mono text-sm font-bold">
                            ${order.amount.toLocaleString()}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
