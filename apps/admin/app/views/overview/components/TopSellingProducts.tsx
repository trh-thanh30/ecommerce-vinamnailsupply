'use client';

import { useState } from 'react';
import { useMounted } from '@/app/hooks/use-mounted';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import Image from 'next/image';
import { Tabs, TabsList, TabsTrigger } from '@repo/ui/tabs';
import { Skeleton } from '@repo/ui/skeleton';
import { useTopProducts } from '../../../features/dashboard/hooks/use-dashboard';

export function TopSellingProducts() {
  const mounted = useMounted();
  const [sortBy, setSortBy] = useState<'revenue' | 'sales'>('revenue');

  const { data, isLoading } = useTopProducts(sortBy, 5);
  const products = data?.products || [];

  if (!mounted) return null;

  return (
    <Card className="h-full flex flex-col border-muted/60 overflow-hidden">
      <CardHeader className="h-[84px] flex flex-row items-center justify-between bg-muted/10 border-b">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg font-medium">Top Products</CardTitle>
        </div>
        <Tabs
          value={sortBy}
          onValueChange={(v) => setSortBy(v as 'revenue' | 'sales')}
          className="mt-0"
        >
          <TabsList className="h-7 p-0.5 bg-background border">
            <TabsTrigger
              value="revenue"
              className="text-xs h-6 px-3 font-bold uppercase tracking-wider"
            >
              Revenue
            </TabsTrigger>
            <TabsTrigger
              value="sales"
              className="text-xs h-6 px-3 font-bold uppercase tracking-wider"
            >
              Sales
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="pl-6 h-9 text-xs uppercase font-bold tracking-wider w-[40%]">
                Product
              </TableHead>
              <TableHead className="h-9 text-xs uppercase font-bold tracking-wider w-[25%]">
                Category
              </TableHead>
              <TableHead className="h-9 text-center text-xs uppercase font-bold tracking-wider w-[15%]">
                Total Sales
              </TableHead>
              <TableHead className="pr-6 h-9 text-right text-xs uppercase font-bold tracking-wider w-[20%]">
                Revenue
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i} className="h-[72px]">
                  <TableCell className="pl-6 py-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded-lg" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-4 w-20" />
                  </TableCell>
                  <TableCell className="py-4 text-right">
                    <Skeleton className="h-4 w-12 ml-auto" />
                  </TableCell>
                  <TableCell className="pr-6 py-4 text-right">
                    <Skeleton className="h-4 w-16 ml-auto" />
                  </TableCell>
                </TableRow>
              ))
            ) : products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground text-sm">
                  No data available for this criteria.
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => (
                <TableRow
                  key={product.productId}
                  className="h-[72px] group hover:bg-muted/10 transition-colors"
                >
                  <TableCell className="pl-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted overflow-hidden border">
                        {product.image ? (
                          <Image
                            src={product.image}
                            alt={product.name}
                            width={40}
                            height={40}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-lg">📦</span>
                        )}
                      </div>
                      <span className="font-semibold text-xs">{product.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-4">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-muted/60 text-muted-foreground">
                      {product.category}
                    </span>
                  </TableCell>
                  <TableCell className="py-4 text-center font-mono text-xs font-bold">
                    {product.sales.toLocaleString()}
                  </TableCell>
                  <TableCell className="pr-6 py-4 text-right">
                    <div className="flex justify-end gap-1.5 ml-auto font-mono text-xs tabular-nums font-bold text-primary">
                      <span className="text-sm text-muted-foreground">$</span>
                      <span>{product.revenue.toLocaleString()}</span>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
