'use client';

import { Badge } from '@/app/components/Badge';
import { Table, TableCell } from '@/app/components/data-table/Table';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { TableBody, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { useRecentOrders } from '../../../features/dashboard/hooks/use-dashboard';
import { formatCurrency, formatDate } from '@repo/shared';
import { statusConfig } from '../../../features/orders/components/OrderStatusBadge';

function RecentOrderStatus({ status }: { status: string }) {
  const config = (Object.hasOwn(statusConfig, status) ? statusConfig[status] : undefined) ?? {
    label: status,
    variant: 'outline' as const,
  };

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Badge variant={config.variant}>{config.label}</Badge>
    </span>
  );
}

export function RecentOrders() {
  const { data, isLoading } = useRecentOrders(5);
  const orders = data?.orders || [];

  return (
    <Card className="flex h-full min-w-0 flex-col overflow-hidden border-border/70 shadow-none">
      <CardHeader className="flex flex-col gap-2 space-y-0 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:px-6 md:py-4">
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
                return (
                  <article
                    key={order.id}
                    className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background p-3"
                  >
                    <p className="font-mono text-xs font-semibold [overflow-wrap:anywhere]">
                      {order.id}
                    </p>
                    <dl className="mt-3 space-y-3">
                      <div className="space-y-1">
                        <dt className="text-xs text-muted-foreground">Customer</dt>
                        <dd className="text-sm font-medium [overflow-wrap:anywhere]">
                          {order.customer}
                        </dd>
                      </div>
                      <div className="space-y-1">
                        <dt className="text-xs text-muted-foreground">Email</dt>
                        <dd className="text-xs [overflow-wrap:anywhere]">{order.email}</dd>
                      </div>
                      <div className="space-y-1">
                        <dt className="text-xs text-muted-foreground">Amount</dt>
                        <dd className="text-sm font-semibold tabular-nums">
                          {formatCurrency(order.amount)}
                        </dd>
                      </div>
                      <div className="space-y-1">
                        <dt className="text-xs text-muted-foreground">Created</dt>
                        <dd className="text-xs text-muted-foreground">
                          <time dateTime={order.date}>
                            {formatDate(order.date, { showTime: true, month: 'short' })}
                          </time>
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                      <RecentOrderStatus status={order.status} />
                      <Link
                        href={`/orders/${order.id}`}
                        aria-label={`View order ${order.id}`}
                        className="inline-flex min-h-10 shrink-0 items-center gap-2 text-xs font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        View order
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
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
                    return (
                      <TableRow key={order.id} className="transition-colors hover:bg-muted/20">
                        <TableCell className="pl-6 py-4 align-top">
                          <Link href={`/orders/${order.id}`} className="block">
                            <div className="flex flex-col gap-1">
                              <span className="text-xs font-medium text-foreground">
                                {order.id}
                              </span>
                              <time
                                className="mt-1 text-[11px] leading-4 text-foreground/70"
                                dateTime={order.date}
                                title={formatDate(order.date, { showTime: true })}
                              >
                                {formatDate(order.date, { showTime: true, month: 'short' })}
                              </time>
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-sm font-medium text-foreground">
                              {order.customer}
                            </span>
                            <span className="mt-1 text-xs text-foreground/70">{order.email}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <RecentOrderStatus status={order.status} />
                        </TableCell>
                        <TableCell className="pr-6 py-4 text-right">
                          <span className="text-sm font-normal tabular-nums">
                            {formatCurrency(order.amount)}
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
