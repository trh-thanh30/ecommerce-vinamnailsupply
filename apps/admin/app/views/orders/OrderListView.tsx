'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useOrders } from '@/app/features/orders/hooks/useOrders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, type Order } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Eye, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { OrderStats } from '../../features/orders/components/OrderStats';
import { OrderStatusBadge } from '../../features/orders/components/OrderStatusBadge';
import {
  getLatestPayment,
  getPaymentMethodLabel,
  PaymentStatusBadge,
} from '../../features/orders/components/PaymentMeta';

export function OrderListView() {
  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    dateRange,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setDateRange,
    handleSort,
  } = useTableControls();

  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data, isLoading, isFetching, refetch } = useOrders({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
  });

  const orders = useMemo(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.meta?.pagination?.total ?? 0;
  const totalPages = data?.meta?.pagination?.totalPages ?? 1;

  const columns: Column<Order>[] = [
    {
      header: 'Order Code',
      accessorKey: 'order_code',
      sortable: true,
      cell: (order) => (
        <span className="font-bold text-primary font-mono text-sm tracking-tighter uppercase whitespace-nowrap">
          #{order.order_code}
        </span>
      ),
    },
    {
      header: 'Date',
      accessorKey: 'created_at',
      sortable: true,
      cell: (order) => (
        <div className="flex flex-col">
          <span className="text-xs font-semibold whitespace-nowrap">
            {formatDate(order.created_at, { showTime: false })}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {formatDate(order.created_at, { showTime: true }).split(' ')[1]}
          </span>
        </div>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'receiver_name',
      sortable: true,
      cell: (order) => (
        <div className="flex flex-col max-w-50">
          <span className="font-bold text-xs truncate capitalize">{order.receiver_name}</span>
          <span className="text-[10px] text-muted-foreground font-mono">
            {order.receiver_phone}
          </span>
        </div>
      ),
    },
    {
      header: 'Items',
      accessorKey: 'items',
      className: 'text-center',
      cell: (order) => (
        <div className="flex items-center justify-center w-full">
          <span className="bg-secondary/50 text-secondary-foreground text-[10px] font-bold px-2 py-0.5 rounded-md min-w-6">
            {order.items?.length || 0}
          </span>
        </div>
      ),
    },
    {
      header: 'Total',
      accessorKey: 'total_amount',
      sortable: true,
      cell: (order) => (
        <span className="font-semibold text-sm tracking-wider text-emerald-600">
          ${Number(order.total_amount).toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      sortable: true,
      cell: (order) => <OrderStatusBadge status={order.status} />,
    },
    {
      header: 'Payment',
      accessorKey: 'payments',
      cell: (order) => {
        const latestPayment = getLatestPayment(order);

        return (
          <div className="flex flex-col gap-1 min-w-32">
            <PaymentStatusBadge status={latestPayment?.status} />
            <span className="text-[10px] text-muted-foreground font-semibold">
              {getPaymentMethodLabel(latestPayment?.payment_method)}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (order) => (
        <Link href={`/orders/${order.order_code}`}>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary rounded-full transition-colors"
          >
            <Eye className="h-4 w-4" />
            <span className="sr-only">Details</span>
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <ListLayOut>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">Order Management</h2>
            <p className="text-sm text-muted-foreground mt-1 font-medium">
              Monitoring and processing customer orders.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className={cn(
                'h-9 border-dashed font-semibold transition-all hover:border-solid',
                isFetching && 'bg-accent',
              )}
              disabled={isFetching}
              onClick={() => refetch()}
            >
              <RefreshCw className={cn('h-4 w-4 mr-2', isFetching && 'animate-spin')} />
              {isFetching ? 'Syncing...' : 'Sync Data'}
            </Button>
          </div>
        </div>

        <OrderStats />

        <DataTableCard
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Filter by code, name, phone..."
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          showDatePicker={true}
          data={orders}
          columns={columns}
          getRowId={(o) => o.id}
          isLoading={isLoading}
          emptyMessage="No matching orders found."
          sortField={sortField}
          sortOrder={sortOrder}
          onSort={handleSort}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </ListLayOut>
  );
}
