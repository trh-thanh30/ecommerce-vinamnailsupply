'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useOrders } from '@/app/features/orders/hooks/useOrders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls, type FilterConfig } from '@/app/hooks/use-table-controls';
import {
  formatDate,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  summarizePayments,
  type Order,
  type OrderSource,
  type OrderStatus,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Eye, Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { OrderStats } from '../../features/orders/components/OrderStats';
import { OrderStatusBadge } from '../../features/orders/components/OrderStatusBadge';
import {
  PaymentMethodBadge,
  PaymentStatusBadge,
} from '../../features/orders/components/PaymentMeta';
import { OrderTableToolbar } from './components/OrderTableToolbar';

// --- Order List View ---
export function OrderListView() {
  // Default date range: show all orders by default
  const initialDateRange = undefined;

  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    status,
    dateRange,
    filters,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setStatus,
    setDateRange,
    handleSort,
    clearSort,
    setSortDirect,
    setFilters,
    resetAll,
  } = useTableControls({
    initialDateRange,
  });

  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data, isLoading, isFetching } = useOrders({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
    status: status === 'ALL' ? undefined : (status as OrderStatus),
    source: filters.source as OrderSource | undefined,
    startDate: dateRange?.from || undefined,
    endDate: dateRange?.to || undefined,
    ...filters,
  });

  const orders = useMemo(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;

  const columns: Column<Order>[] = [
    {
      header: 'Order Code',
      accessorKey: 'order_code',
      cell: (order) => (
        <Link
          href={`/orders/${order.order_code}`}
          className="font-semibold text-primary hover:underline font-mono text-sm tracking-wider uppercase whitespace-nowrap"
        >
          #{resolveOrderDisplayNumber(order)}
        </Link>
      ),
    },
    {
      header: 'Invoice Number',
      accessorKey: 'invoice_number',
      cell: (order) => (
        <span
          className="inline-block max-w-40 truncate align-bottom font-mono text-sm font-semibold uppercase"
          title={resolveInvoiceNumber(order.invoice_number)}
        >
          {resolveInvoiceNumber(order.invoice_number)}
        </span>
      ),
    },
    {
      header: 'Date',
      accessorKey: 'created_at',
      sortable: true,
      cell: (order) => (
        <div className="flex flex-col">
          <span className="text-sm font-semibold whitespace-nowrap">
            {formatDate(order.created_at, { showTime: false })}
          </span>
          <span className="text-xs text-muted-foreground font-mono">
            {formatDate(order.created_at, { showTime: true }).split(' ')[1]}
          </span>
        </div>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'receiver_name',
      cell: (order) => (
        <div className="flex flex-col max-w-50">
          <span className="font-semibold text-sm truncate capitalize leading-tight">
            {order.receiver_name}
          </span>
          <span className="text-[10px] text-muted-foreground font-mono leading-tight">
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
          <span className="bg-secondary/50 text-secondary-foreground text-xs font-bold px-1.5 py-0.5 rounded-md min-w-6">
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
        <span className="font-bold text-sm tracking-wider text-emerald-600">
          £{Number(order.total_amount).toFixed(2)}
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
        const paymentSummary = summarizePayments(order.payments ?? [], order.total_amount);
        return <PaymentStatusBadge status={paymentSummary.status} />;
      },
    },
    {
      header: 'Payment Method',
      accessorKey: 'payments',
      cell: (order) => {
        const paymentSummary = summarizePayments(order.payments ?? [], order.total_amount);
        return <PaymentMethodBadge method={paymentSummary.method} />;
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
            className="h-8 w-8 p-0 hover:bg-muted hover:text-foreground rounded-full transition-all hover:scale-110 active:scale-95"
          >
            <Eye className="h-4 w-4" />
            <span className="sr-only">Details</span>
          </Button>
        </Link>
      ),
    },
  ];

  const renderMobileCard = (order: Order) => {
    const paymentSummary = summarizePayments(order.payments ?? [], order.total_amount);

    return (
      <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href={`/orders/${order.order_code}`}
                className="truncate hover:cursor-pointer font-mono text-sm font-semibold uppercase tracking-wider text-primary"
              >
                #{resolveOrderDisplayNumber(order)}
              </Link>
              <p className="mt-1 truncate font-mono text-xs text-muted-foreground">
                Invoice: {resolveInvoiceNumber(order.invoice_number)}
              </p>
              <p className="mt-1 truncate text-sm font-semibold capitalize">
                {order.receiver_name}
              </p>
              <p className="mt-1 text-[11px] font-mono text-muted-foreground">
                {order.receiver_phone}
              </p>
            </div>
            <OrderStatusBadge status={order.status} />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Total
              </p>
              <p className="mt-1 text-sm font-bold text-emerald-600">
                £{Number(order.total_amount).toFixed(2)}
              </p>
            </div>
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Items
              </p>
              <p className="mt-1 text-sm font-bold">{order.items?.length || 0}</p>
            </div>
          </div>

          <div className="mt-3 rounded-lg border border-dashed border-border/70 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Payment
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <PaymentStatusBadge status={paymentSummary.status} />
              <PaymentMethodBadge method={paymentSummary.method} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
          <p className="truncate text-xs text-muted-foreground">
            {formatDate(order.created_at, { showTime: true })}
          </p>
          <Link href={`/orders/${order.order_code}`}>
            <Button variant="outline" size="sm" className="h-8 px-3 text-xs">
              <Eye className="mr-1 h-3.5 w-3.5" />
              Details
            </Button>
          </Link>
        </div>
      </div>
    );
  };

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Orders</h2>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              Manage and track all customer orders from this central dashboard.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link href="/orders/create">
              <Button size="sm" className="h-9 w-full gap-2 font-semibold sm:w-auto">
                <Plus className="h-4 w-4" />
                Create Order
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                'h-9 w-full border-dashed font-semibold transition-all hover:border-solid hover:bg-accent/50 sm:w-auto',
                isFetching && 'bg-accent',
              )}
              disabled={isFetching}
              onClick={() => resetAll()}
            >
              <RefreshCw className={cn('h-4 w-4 mr-2', isFetching && 'animate-spin')} />
              Reset & Sync
            </Button>
          </div>
        </div>

        <OrderStats />

        <div className="flex min-w-0 flex-col space-y-4 lg:flex-1 lg:min-h-0">
          <DataTableCard
            searchQuery={searchQuery ?? undefined}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Quick search..."
            data={orders}
            columns={columns}
            renderMobileCard={renderMobileCard}
            getRowId={(o) => o.id}
            isLoading={isLoading}
            emptyMessage="No matching orders found."
            sortField={sortField ?? undefined}
            sortOrder={sortOrder ?? undefined}
            onSort={handleSort}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            sortSelect={
              <OrderTableToolbar
                sortField={sortField ?? undefined}
                sortOrder={(sortOrder as 'asc' | 'desc' | undefined) ?? undefined}
                onSortClear={clearSort}
                onSortChange={setSortDirect}
                status={status}
                onStatusChange={setStatus}
                paymentStatus={filters.paymentStatus as string}
                paymentMethod={filters.paymentMethod as string}
                onPaymentFilterChange={(newFilters) =>
                  setFilters((prev: FilterConfig) => ({ ...prev, ...newFilters }))
                }
                source={filters.source as string}
                onSourceChange={(source) =>
                  setFilters((prev: FilterConfig) => ({ ...prev, source }))
                }
                invoiceStatus={filters.invoiceStatus as string}
                onInvoiceStatusChange={(invoiceStatus) =>
                  setFilters((prev: FilterConfig) => ({ ...prev, invoiceStatus }))
                }
                dateRange={dateRange}
                initialDateRange={initialDateRange}
                onDateRangeChange={setDateRange}
              />
            }
          />
        </div>
      </div>
    </ListLayOut>
  );
}
