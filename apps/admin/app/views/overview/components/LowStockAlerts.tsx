import { Badge } from '@repo/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { AlertCircle, AlertTriangle } from 'lucide-react';

const lowStockProducts = [
  {
    name: 'Leather Handbag',
    sku: 'BG-001',
    stock: 2,
    status: 'CRITICAL',
  },
  {
    name: 'Wireless Earbuds',
    sku: 'EL-055',
    stock: 8,
    status: 'WARNING',
  },
  {
    name: 'Silk Scarf',
    sku: 'AC-022',
    stock: 1,
    status: 'CRITICAL',
  },
  {
    name: 'Minimalist Watch',
    sku: 'WT-099',
    stock: 12,
    status: 'WARNING',
  },
];

export function LowStockAlerts() {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
        <AlertTriangle className="h-4 w-4 text-amber-500" />
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-xs">Product</TableHead>
              <TableHead className="text-xs">Stock</TableHead>
              <TableHead className="text-right text-xs">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lowStockProducts.map((product) => (
              <TableRow key={product.sku} className="group">
                <TableCell className="py-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-medium">{product.name}</span>
                    <span className="text-xs text-muted-foreground uppercase">{product.sku}</span>
                  </div>
                </TableCell>
                <TableCell className="py-2 text-xs font-semibold">{product.stock}</TableCell>
                <TableCell className="py-2 text-right">
                  <Badge
                    variant={product.status === 'CRITICAL' ? 'error' : 'warning'}
                    className="text-xs px-1.5 py-0.5 uppercase tracking-wider flex items-center gap-1 w-fit ml-auto font-bold"
                  >
                    {product.status === 'CRITICAL' ? (
                      <AlertCircle className="h-3 w-3" />
                    ) : (
                      <AlertTriangle className="h-3 w-3" />
                    )}
                    {product.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
