'use client';

import Link from 'next/link';
import { AlertCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { useLowStock } from '../../../features/dashboard/hooks/use-dashboard';
import { cn } from '@repo/ui/lib/utils';

export function LowStockAlerts() {
  const { data, isLoading } = useLowStock(5);
  const products = data?.products || [];

  return (
    <Card className="flex h-full min-w-0 flex-col overflow-hidden border-border/70 shadow-none">
      <CardHeader className="flex flex-col gap-2 space-y-0 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:px-6 md:py-4">
        <div>
          <CardTitle className="text-lg font-semibold">Low Stock Alerts</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Showing up to 5 items that need replenishment.
          </p>
        </div>
        <Button asChild variant="ghost" size="sm" className="w-fit">
          <Link href="/inventory">
            Inventory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="min-w-0 flex-1 overflow-x-hidden p-3 sm:p-0">
        {isLoading ? (
          <div className="space-y-2 sm:p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border/70 p-4 sm:border-0 sm:p-0">
                <div className="space-y-2 sm:hidden">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-16" />
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-10" />
                    <Skeleton className="h-5 w-24" />
                  </div>
                </div>
                <div className="hidden sm:grid sm:grid-cols-[1.7fr_0.7fr_1fr] sm:items-center sm:gap-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-10" />
                  <Skeleton className="ml-auto h-5 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="px-1 py-5 text-sm text-muted-foreground sm:px-6">
            All products are well stocked.
          </div>
        ) : (
          <>
            <div className="space-y-2 sm:hidden">
              {products.map((product) => {
                const isOut = product.status === 'OUT_OF_STOCK';
                return (
                  <Link
                    key={product.sku ?? product.name}
                    href="/inventory"
                    className="block min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background p-3 transition-colors hover:bg-muted/20"
                  >
                    <p className="text-sm font-semibold leading-5 [overflow-wrap:anywhere]">
                      {product.name}
                    </p>
                    <dl className="mt-3 grid grid-cols-2 gap-3">
                      <div className="col-span-2 min-w-0 space-y-1">
                        <dt className="text-xs text-muted-foreground">SKU</dt>
                        <dd className="font-mono text-xs [overflow-wrap:anywhere]">
                          {product.sku ?? 'NO-SKU'}
                        </dd>
                      </div>
                      <div className="space-y-1">
                        <dt className="text-xs text-muted-foreground">Stock</dt>
                        <dd className="text-sm font-semibold tabular-nums">{product.stock}</dd>
                      </div>
                      <div className="space-y-1">
                        <dt className="text-xs text-muted-foreground">Minimum</dt>
                        <dd className="text-sm font-medium tabular-nums">{product.minStock}</dd>
                      </div>
                    </dl>
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          isOut ? 'bg-red-500' : 'bg-amber-500',
                        )}
                      />
                      {isOut ? 'Out of stock' : 'Low stock'}
                    </p>
                  </Link>
                );
              })}
            </div>

            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="h-10 pl-6 text-xs font-bold uppercase tracking-wider">
                      Product
                    </TableHead>
                    <TableHead className="h-10 text-xs font-bold uppercase tracking-wider">
                      Stock
                    </TableHead>
                    <TableHead className="h-10 pr-6 text-right text-xs font-bold uppercase tracking-wider">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => {
                    const isOut = product.status === 'OUT_OF_STOCK';
                    return (
                      <TableRow
                        key={product.sku ?? product.name}
                        className="transition-colors hover:bg-muted/20"
                      >
                        <TableCell className="pl-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold">{product.name}</span>
                            <span className="mt-1 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                              {product.sku ?? 'NO-SKU'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-4 text-sm font-semibold">
                          {product.stock}
                        </TableCell>
                        <TableCell className="pr-6 py-4 text-right">
                          <Badge
                            variant={isOut ? 'error' : 'warning'}
                            className="ml-auto flex w-fit min-w-[104px] items-center justify-center gap-1 whitespace-nowrap px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                          >
                            {isOut ? (
                              <AlertCircle className="h-3 w-3" />
                            ) : (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            {product.status.replace(/_/g, ' ')}
                          </Badge>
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
