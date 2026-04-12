'use client';

import { useMounted } from '@/app/hooks/use-mounted';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { TrendingUp } from 'lucide-react';

const topProducts = [
  {
    name: 'Luxury Leather Bag',
    category: 'Accessories',
    revenue: 4500,
    sales: 120,
    image: '👜',
  },
  {
    name: 'Professional Camera',
    category: 'Electronics',
    revenue: 3800,
    sales: 45,
    image: '📷',
  },
  {
    name: 'Wireless Earbuds',
    category: 'Electronics',
    revenue: 2900,
    sales: 210,
    image: '🎧',
  },
  {
    name: 'Designer Sunglasses',
    category: 'Fashion',
    revenue: 2100,
    sales: 85,
    image: '🕶️',
  },
  {
    name: 'Silk Tie',
    category: 'Fashion',
    revenue: 1200,
    sales: 60,
    image: '👔',
  },
];

export function TopSellingProducts() {
  const mounted = useMounted();
  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">Top Selling Products</CardTitle>
        <TrendingUp className="h-4 w-4 text-emerald-500" />
      </CardHeader>
      <CardContent className="flex-1 overflow-auto p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Product</TableHead>
              <TableHead className="text-center">Sales</TableHead>
              <TableHead className="text-right pr-6">Revenue</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {topProducts.map((product) => (
              <TableRow key={product.name} className="group">
                <TableCell className="pl-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-lg">
                      {product.image}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold truncate max-w-[150px]">
                        {product.name}
                      </span>
                      <span className="text-xs text-muted-foreground uppercase tracking-tight">
                        {product.category}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <span className="text-sm font-medium">{product.sales}</span>
                  <span className="text-xs text-muted-foreground ml-1 italic">sold</span>
                </TableCell>
                <TableCell className="text-right pr-6">
                  <div className="flex justify-between w-[70px] ml-auto font-mono text-sm tabular-nums font-bold">
                    <span className="text-muted-foreground mr-1">$</span>
                    <span>
                      {mounted ? product.revenue.toLocaleString() : product.revenue.toString()}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="px-6 py-4 border-t border-dashed">
          <p className="text-xs text-muted-foreground italic text-center">
            Top performers by revenue this month.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
