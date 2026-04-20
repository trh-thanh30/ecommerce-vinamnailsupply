'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Box } from 'lucide-react';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@repo/ui/tabs';
import { useTopProducts } from '../../../features/dashboard/hooks/use-dashboard';

function ProductThumb({ image, name }: { image: string | null; name: string }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-muted/40 sm:h-11 sm:w-11 sm:rounded-2xl">
      {image ? (
        <Image
          src={image}
          alt={name}
          width={44}
          height={44}
          className="h-full w-full object-cover"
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
    <Card className="flex h-full min-w-0 flex-col overflow-hidden border-muted/60 shadow-sm">
      <CardHeader className="flex flex-col gap-3 border-b bg-muted/10 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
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
            <TabsList className="h-8 border bg-background p-1">
              <TabsTrigger
                value="revenue"
                className="h-6 px-2.5 text-[11px] font-bold uppercase tracking-wider"
              >
                Revenue
              </TabsTrigger>
              <TabsTrigger
                value="sales"
                className="h-6 px-2.5 text-[11px] font-bold uppercase tracking-wider"
              >
                Sales
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent className="min-w-0 flex-1 overflow-x-hidden p-3 sm:p-0">
        {isLoading ? (
          <div className="space-y-2 sm:p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-border/70 p-4 sm:border-0 sm:p-0">
                <div className="space-y-3 sm:hidden">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-11 w-11 rounded-2xl" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-14" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                </div>
                <div className="hidden sm:grid sm:grid-cols-[1.6fr_0.9fr_0.7fr_0.8fr] sm:items-center sm:gap-4">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-4 w-20" />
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
            <div className="space-y-2 sm:hidden">
              {products.map((product, index) => (
                <Link
                  key={product.productId}
                  href="/products"
                  className="block min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background p-3 transition-colors hover:bg-muted/20"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                      #{index + 1}
                    </div>
                    <ProductThumb image={product.image} name={product.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{product.name}</p>
                      <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        {product.category}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-muted/30 px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                        Sales
                      </p>
                      <p className="mt-1 font-mono text-xs font-bold sm:text-sm">
                        {product.sales.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-lg bg-muted/30 px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                        Revenue
                      </p>
                      <p className="mt-1 font-mono text-xs font-bold sm:text-sm">
                        ${product.revenue.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="h-10 w-[42%] pl-6 text-xs font-bold uppercase tracking-wider">
                      Product
                    </TableHead>
                    <TableHead className="h-10 w-[23%] text-xs font-bold uppercase tracking-wider">
                      Category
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
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            #{index + 1}
                          </div>
                          <ProductThumb image={product.image} name={product.name} />
                          <span className="truncate text-sm font-semibold">{product.name}</span>
                        </Link>
                      </TableCell>
                      <TableCell className="py-4">
                        <span className="rounded-full bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {product.category}
                        </span>
                      </TableCell>
                      <TableCell className="py-4 text-center font-mono text-sm font-bold">
                        {product.sales.toLocaleString()}
                      </TableCell>
                      <TableCell className="pr-6 py-4 text-right">
                        <span className="font-mono text-sm font-bold">
                          ${product.revenue.toLocaleString()}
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
