'use client';

import { Badge } from '@repo/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import { Skeleton } from '@repo/ui/skeleton';
import { useLowStock } from '../../../features/dashboard/hooks/use-dashboard';

export function LowStockAlerts() {
  const { data, isLoading } = useLowStock(5);
  const products = data?.products || [];

  return (
    <Card className="col-span-1 lg:col-span-4 h-full flex flex-col border-muted/60 overflow-hidden">
      <CardHeader className="h-[84px] bg-muted/10 border-b flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-medium">Low Stock Alerts</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="pl-6 h-9 text-xs uppercase font-bold tracking-wider">
                Product
              </TableHead>
              <TableHead className="h-9 text-xs uppercase font-bold tracking-wider">
                Stock
              </TableHead>
              <TableHead className="pr-6 h-9 text-right text-xs uppercase font-bold tracking-wider">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell className="pl-6 py-3">
                    <div className="flex flex-col gap-1">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-2 w-16" />
                    </div>
                  </TableCell>
                  <TableCell className="py-3">
                    <Skeleton className="h-3 w-8" />
                  </TableCell>
                  <TableCell className="pr-6 py-3 text-right">
                    <Skeleton className="h-5 w-20 ml-auto" />
                  </TableCell>
                </TableRow>
              ))
            ) : products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="h-24 text-center text-muted-foreground text-sm">
                  All products are well stocked.
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => (
                <TableRow key={product.sku} className="group hover:bg-muted/20 transition-colors">
                  <TableCell className="pl-6 py-3">
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs leading-none">{product.name}</span>
                      <span className="text-[10px] text-muted-foreground mt-1 font-mono uppercase">
                        {product.sku}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="py-3 text-xs font-semibold">{product.stock}</TableCell>
                  <TableCell className="pr-6 py-3 text-right">
                    <Badge
                      variant={product.status === 'OUT_OF_STOCK' ? 'error' : 'warning'}
                      className="text-[9px] px-1.5 py-0.5 uppercase tracking-wider flex items-center gap-1 w-fit ml-auto font-bold"
                    >
                      {product.status === 'OUT_OF_STOCK' ? (
                        <AlertCircle className="h-2.5 w-2.5" />
                      ) : (
                        <AlertTriangle className="h-2.5 w-2.5" />
                      )}
                      {product.status.replace(/_/g, ' ')}
                    </Badge>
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
