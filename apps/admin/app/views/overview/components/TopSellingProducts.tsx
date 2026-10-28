'use client';

import { Table, TableCell } from '@/app/components/data-table/Table';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Box } from 'lucide-react';
import { formatCurrency } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { TableBody, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@repo/ui/tabs';
import { useTopProducts } from '../../../features/dashboard/hooks/use-dashboard';

function ProductThumb({ image, name }: { image: string | null; name: string }) {
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-surface-subtle sm:h-11 sm:w-11 sm:rounded-2xl">
      {image ? (
        <Image
          src={image}
          alt={name}
          width={56}
          height={56}
          sizes="(min-width: 640px) 44px, 56px"
          className="h-full w-full object-contain"
        />
      ) : (
        <Box className="h-4 w-4 text-muted-foreground" />
      )}
    </div>
  );
}

export function TopSellingProducts() {
  const [sortBy, setSortBy] = useState<'revenue' | 'sales'>('revenue');
  const { data, isLoading } = useTopProducts(sortBy, 5);
  const products = data?.products || [];

  return (
    <Card className="flex h-full min-w-0 flex-col overflow-hidden border-border/70 shadow-none">
      <CardHeader className="flex flex-col gap-3 space-y-0 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:px-6 md:py-4">
        <div>
          <CardTitle className="text-lg font-semibold">Top Products</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Track the best performers by revenue or sales.
          </p>
        </div>
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <Button asChild variant="ghost" size="sm" className="inline-flex">
            <Link href="/products">
              Products
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Tabs
            value={sortBy}
            onValueChange={(v) => setSortBy(v as 'revenue' | 'sales')}
            className="mt-0"
          >
            <TabsList className="h-8 gap-1 bg-transparent p-0">
              <TabsTrigger
                value="revenue"
                className="h-8 px-2.5 text-xs font-medium data-[state=active]:bg-muted data-[state=active]:shadow-none"
              >
                Revenue
              </TabsTrigger>
              <TabsTrigger
                value="sales"
                className="h-8 px-2.5 text-xs font-medium data-[state=active]:bg-muted data-[state=active]:shadow-none"
              >
                Sales
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent className="min-w-0 flex-1 overflow-x-hidden p-3 sm:p-0">
        {isLoading ? (
          <div className="divide-y divide-border/60 sm:space-y-2 sm:divide-y-0 sm:p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="py-4 sm:p-0">
                <div className="flex min-w-0 items-start gap-2.5 sm:hidden">
                  <Skeleton className="mt-1 h-3 w-3 shrink-0" />
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-3 w-3/4" />
                    </div>
                  </div>
                </div>
                <div className="hidden sm:grid sm:grid-cols-[1.9fr_0.7fr_0.8fr] sm:items-center sm:gap-4">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="ml-auto h-4 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex h-full min-h-40 items-center justify-center text-center text-sm text-muted-foreground">
            No data available for this criteria.
          </div>
        ) : (
          <>
            <div className="divide-y divide-border/60 sm:hidden">
              {products.map((product, index) => (
                <Link
                  key={product.productId}
                  href="/products"
                  className="flex min-w-0 items-start gap-2.5 py-4 transition-colors hover:bg-muted/20"
                >
                  <span className="mt-0.5 w-3 shrink-0 text-center text-[11px] font-medium tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                  <ProductThumb image={product.image} name={product.name} />
                  <div className="min-w-0 flex-1">
                    <p
                      className="line-clamp-2 text-[13px] font-medium leading-5 [overflow-wrap:anywhere]"
                      title={product.name}
                    >
                      {product.name}
                    </p>
                    <p className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {product.sales.toLocaleString('en-GB')}
                        </span>{' '}
                        sold
                      </span>
                      <span>
                        <span className="sr-only">Revenue: </span>
                        <span className="font-semibold tabular-nums text-foreground">
                          {formatCurrency(product.revenue)}
                        </span>
                      </span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="h-10 w-[65%] pl-6 text-xs font-bold uppercase tracking-wider">
                      Product
                    </TableHead>
                    <TableHead className="h-10 w-[15%] text-center text-xs font-bold uppercase tracking-wider">
                      Sales
                    </TableHead>
                    <TableHead className="h-10 w-[20%] pr-6 text-right text-xs font-bold uppercase tracking-wider">
                      Revenue
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product, index) => (
                    <TableRow
                      key={product.productId}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <TableCell className="pl-6 py-4">
                        <Link href="/products" className="flex items-center gap-3">
                          <span className="w-5 shrink-0 text-xs font-normal tabular-nums text-foreground/70">
                            #{index + 1}
                          </span>
                          <ProductThumb image={product.image} name={product.name} />
                          <span className="truncate text-sm font-medium text-foreground">
                            {product.name}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="py-4 text-center text-sm font-normal tabular-nums">
                        {product.sales.toLocaleString('en-GB')}
                      </TableCell>
                      <TableCell className="pr-6 py-4 text-right">
                        <span className="text-sm font-normal tabular-nums">
                          {formatCurrency(product.revenue)}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
