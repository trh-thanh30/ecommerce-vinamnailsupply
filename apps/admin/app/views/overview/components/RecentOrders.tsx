import { Badge } from '@repo/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { CheckCircle2, Clock, Loader2, Truck, ShoppingCart, XCircle } from 'lucide-react';

const recentOrders = [
  {
    id: 'ORD001',
    customer: 'John Doe',
    email: 'john@example.com',
    amount: '$250.00',
    status: 'DELIVERED',
    date: '2024-03-20',
  },
  {
    id: 'ORD002',
    customer: 'Jane Smith',
    email: 'jane@example.com',
    amount: '$120.50',
    status: 'PROCESSING',
    date: '2024-03-21',
  },
  {
    id: 'ORD003',
    customer: 'Robert Johnson',
    email: 'robert@example.com',
    amount: '$540.00',
    status: 'PENDING',
    date: '2024-03-21',
  },
  {
    id: 'ORD004',
    customer: 'Emily Davis',
    email: 'emily@example.com',
    amount: '$89.99',
    status: 'SHIPPING',
    date: '2024-03-22',
  },
  {
    id: 'ORD005',
    customer: 'Michael Brown',
    email: 'michael@example.com',
    amount: '$310.00',
    status: 'CANCELLED',
    date: '2024-03-22',
  },
];

const statusMap: Record<
  string,
  {
    label: string;
    variant:
      | 'success'
      | 'pending'
      | 'warning'
      | 'info'
      | 'error'
      | 'destructive'
      | 'outline'
      | 'default'
      | 'secondary'
      | null
      | undefined;
    icon: React.ElementType;
  }
> = {
  PENDING: { label: 'Pending', variant: 'warning', icon: Clock },
  PROCESSING: { label: 'Processing', variant: 'pending', icon: Loader2 },
  SHIPPING: { label: 'Shipping', variant: 'info', icon: Truck },
  DELIVERED: { label: 'Delivered', variant: 'success', icon: CheckCircle2 },
  CANCELLED: { label: 'Cancelled', variant: 'error', icon: XCircle },
};

export function RecentOrders() {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">Recent Orders</CardTitle>
        <ShoppingCart className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="flex-1 overflow-auto p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px] pl-6">Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right pr-6">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentOrders.map((order) => {
              const status = statusMap[order.status];
              return (
                <TableRow key={order.id}>
                  <TableCell className="font-medium text-xs font-mono pl-6">{order.id}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{order.customer}</span>
                      <span className="text-xs text-muted-foreground">{order.email}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {status && (
                      <Badge
                        variant={status.variant}
                        className="text-xs px-2 py-0.5 flex items-center gap-1 w-fit font-bold uppercase tracking-wider"
                      >
                        <status.icon className="h-3 w-3" />
                        {status.label}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-semibold pr-6">
                    <div className="flex justify-between w-[70px] ml-auto font-mono text-sm tabular-nums font-bold">
                      <span className="text-muted-foreground">$</span>
                      <span>{order.amount.replace('$', '')}</span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
