'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTable } from '@/app/components/data-table/data-table';
import { useCustomerOrders } from '@/app/features/customers/hooks/use-customers';
import {
  formatDate,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  type Order,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Eye, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

export function CustomerOrderHistoryCard({ customerId }: { customerId: string }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const { data, isLoading, isFetching } = useCustomerOrders(customerId, {
    page,
    limit: pageSize,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const orders = useMemo(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;
  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return orders;

    return orders.filter((order) => {
      const haystack = [
        order.order_code,
        order.invoice_number,
        order.status,
        ...(order.items?.map((item) => item.name) ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [orders, searchQuery]);
  const isLocalSearch = Boolean(searchQuery.trim());

  const columns: Column<Order>[] = [
    {
      header: 'Order Code',
      accessorKey: 'order_code',
      cell: (order) => (
        <span className="font-mono text-xs font-semibold uppercase">
          #{resolveOrderDisplayNumber(order)}
        </span>
      ),
    },
    {
      header: 'Invoice Number',
      accessorKey: 'invoice_number',
      cell: (order) => (
        <span
          className="inline-block max-w-40 truncate align-bottom font-mono text-xs font-semibold uppercase"
          title={resolveInvoiceNumber(order.invoice_number)}
        >
          {resolveInvoiceNumber(order.invoice_number)}
        </span>
      ),
    },
    {
      header: 'Date',
      accessorKey: 'created_at',
      cell: (order) => formatDate(order.created_at, { showTime: true }),
    },
    {
      header: 'Purchased Products',
      accessorKey: 'items',
      cell: (order) => {
        const itemNames = order.items?.map((item) => item.name).filter(Boolean) ?? [];

        return (
          <div className="max-w-sm">
            <p className="line-clamp-2 text-sm font-medium">
              {itemNames.length ? itemNames.join(', ') : 'No items'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{order.items?.length || 0} item(s)</p>
          </div>
        );
      },
    },
    {
      header: 'Total',
      accessorKey: 'total_amount',
      cell: (order) => Number(order.total_amount).toLocaleString(),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: (order) => <span className="text-xs font-medium uppercase">{order.status}</span>,
    },
    {
      header: 'Details',
      accessorKey: 'id',
      className: 'text-right',
      cell: (order) => (
        <Link href={`/orders/${order.order_code}`}>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Eye className="h-4 w-4" />
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <Card className="min-w-0 overflow-hidden">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle>Purchased Products</CardTitle>
        <CardDescription className="line-clamp-2">
          Review this customer&apos;s order history and purchased items.
        </CardDescription>
      </CardHeader>
      <CardContent className="min-w-0 space-y-4 px-4 sm:px-6">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search orders or products..."
            className="pl-8"
          />
        </div>

        <DataTable
          data={filteredOrders}
          columns={columns}
          getRowId={(order) => order.id}
          isLoading={isLoading}
          isFetching={isFetching}
          emptyMessage="This customer has no orders yet."
          currentPage={isLocalSearch ? 1 : page}
          pageSize={pageSize}
          totalItems={isLocalSearch ? filteredOrders.length : totalItems}
          totalPages={isLocalSearch ? 1 : totalPages}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          renderMobileCard={(order) => (
            <div className="min-w-0 overflow-hidden rounded-lg border bg-background shadow-sm">
              <div className="min-w-0 space-y-3 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-sm font-bold text-primary">
                    #{resolveOrderDisplayNumber(order)}
                  </span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {order.status}
                  </span>
                </div>
                <div>
                  <p className="line-clamp-2 break-words text-sm font-semibold">
                    {order.items?.map((item) => item.name).join(', ') || 'No items'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {order.items?.length || 0} item(s) purchased
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/30 p-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Date
                    </span>
                    <span className="mt-0.5 text-xs font-medium">
                      {formatDate(order.created_at)}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Total
                    </span>
                    <span className="text-sm font-bold">
                      {Number(order.total_amount).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end border-t bg-muted/10 px-3 py-2">
                <Link href={`/orders/${order.order_code}`}>
                  <Button variant="outline" size="sm" className="h-8 px-4 text-xs font-semibold">
                    View Order
                  </Button>
                </Link>
              </div>
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}
