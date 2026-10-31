'use client';
import { Badge } from '@/app/components/Badge';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import { ResetRefreshButton } from '@/app/components/data-table/ResetRefreshButton';
import { orderKeys } from '@/app/features/orders/api/order.api';
import { useQueryClient } from '@tanstack/react-query';
import ListLayOut from '@/app/components/layout/list';
import { useOrders } from '@/app/features/orders/hooks/useOrders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls, type FilterConfig } from '@/app/hooks/use-table-controls';
import {
  formatCurrency,
  formatDate,
  STORE_TIME_ZONE,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  summarizePayments,
  type Order,
  type OrderSource,
  type OrderStatus,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@repo/ui/tooltip';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useMemo } from 'react';
import { OrderStats } from '../../features/orders/components/OrderStats';
import { OrderStatusBadge } from '../../features/orders/components/OrderStatusBadge';
import {
  PaymentMethodBadge,
  PaymentStatusBadge,
} from '../../features/orders/components/PaymentMeta';
import { OrderSortControl, OrderTableToolbar } from './components/OrderTableToolbar';
import { OrderTableActionMenu } from './components/OrderTableActionMenu';

// --- Order List View ---
const orderCreatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

export function OrderListView() {
  const queryClient = useQueryClient();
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
  const updateFilters = useCallback(
    (nextFilters: FilterConfig) => {
      setFilters((previousFilters) => ({ ...previousFilters, ...nextFilters }));
      setCurrentPage(1);
    },
    [setCurrentPage, setFilters],
  );

  const columns: Column<Order>[] = [
    {
      header: 'Order Code',
      accessorKey: 'order_code',
      cell: (order) => (
        <Link
          href={`/orders/${order.order_code}`}
          className="font-medium text-foreground hover:underline text-sm uppercase whitespace-nowrap"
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
          className="inline-block max-w-40 truncate align-bottom text-sm font-medium uppercase text-foreground"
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
        <span className="whitespace-nowrap text-sm font-normal">
          {formatDate(order.created_at, { showTime: false })}
        </span>
      ),
    },
    {
      header: 'Customer',
      accessorKey: 'receiver_name',
      cell: (order) => (
        <div className="flex flex-col gap-1 max-w-50">
          <span className="font-medium text-sm truncate capitalize leading-tight text-foreground">
            {order.receiver_name}
          </span>
          <span className="text-xs text-foreground/70 leading-4">{order.receiver_phone}</span>
        </div>
      ),
    },
    {
      header: 'Products',
      accessorKey: 'items',
      cell: (order) => {
        const items = order.items ?? [];
        if (!items.length) return <span className="text-foreground/70">—</span>;
        const hiddenItems = items.slice(2);

        return (
          <TooltipProvider delayDuration={250}>
            <div className="flex w-64 flex-col items-start gap-1.5">
              {items.slice(0, 2).map((item) => (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>
                    <Badge
                      variant="info"
                      className="max-w-full cursor-help focus:ring-0 focus:ring-offset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                      tabIndex={0}
                    >
                      <span className="truncate font-normal">{item.name}</span>
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-80 break-words">{item.name}</TooltipContent>
                </Tooltip>
              ))}
              {hiddenItems.length > 0 ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={`${hiddenItems.length} more products`}
                      className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <Badge variant="secondary">
                        <span className="font-normal">+{hiddenItems.length}</span>
                      </Badge>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-80">
                    <ul className="space-y-1">
                      {hiddenItems.map((item) => (
                        <li key={item.id} className="break-words">
                          {item.name}
                        </li>
                      ))}
                    </ul>
                  </TooltipContent>
                </Tooltip>
              ) : null}
            </div>
          </TooltipProvider>
        );
      },
    },
    {
      header: 'Total',
      accessorKey: 'total_amount',
      sortable: true,
      cell: (order) => (
        <span className="font-medium text-sm tracking-wider text-emerald-700">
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
      cell: (order) => <OrderTableActionMenu order={order} />,
    },
  ];

  const renderMobileCard = (order: Order) => {
    const paymentSummary = summarizePayments(order.payments ?? [], order.total_amount);

    return (
      <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
        <dl className="space-y-3 p-3">
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Order</dt>
            <dd>
              <Link
                href={`/orders/${order.order_code}`}
                className="text-sm font-semibold leading-5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]"
              >
                #{resolveOrderDisplayNumber(order)}
              </Link>
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Invoice</dt>
            <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
              {resolveInvoiceNumber(order.invoice_number)}
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Customer</dt>
            <dd className="text-sm font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
              {order.receiver_name || '—'}
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Phone</dt>
            <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
              {order.receiver_phone || '—'}
            </dd>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Total</dt>
              <dd className="text-base font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">
                {formatCurrency(order.total_amount)}
              </dd>
            </div>
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Items</dt>
              <dd className="text-base font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">
                {order.items?.length || 0}
              </dd>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Payment status</dt>
              <dd className="inline-flex items-start gap-1.5 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                <PaymentStatusBadge status={paymentSummary.status} />
              </dd>
            </div>
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Payment method</dt>
              <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                <PaymentMethodBadge method={paymentSummary.method} />
              </dd>
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Created</dt>
            <dd className="text-xs font-medium leading-5 text-foreground">
              <time
                dateTime={new Date(order.created_at).toISOString()}
                title={formatDate(order.created_at, { showTime: true })}
              >
                {orderCreatedDateFormatter.format(new Date(order.created_at))}
              </time>
            </dd>
          </div>
        </dl>

        <div className="flex items-center gap-2 border-t border-border/70 px-3 py-3">
          <div className="mr-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <p className="inline-flex items-center gap-1.5 font-normal">
              <OrderStatusBadge status={order.status} />
            </p>
          </div>
          <div className="shrink-0">
            <OrderTableActionMenu order={order} />
          </div>
        </div>
      </article>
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
            <ResetRefreshButton
              onReset={resetAll}
              isFetching={isFetching}
              onRefresh={() =>
                Promise.all([
                  queryClient.invalidateQueries(
                    { queryKey: orderKeys.lists() },
                    { throwOnError: true },
                  ),
                  queryClient.invalidateQueries(
                    { queryKey: orderKeys.stats() },
                    { throwOnError: true },
                  ),
                ])
              }
            />
            <Link href="/orders/create">
              <Button size="sm" className="h-9 w-full gap-2 font-semibold sm:w-auto">
                <Plus className="h-4 w-4" />
                Create Order
              </Button>
            </Link>
          </div>
        </div>

        <OrderStats />

        <div className="flex min-w-0 flex-col space-y-4 lg:flex-1 lg:min-h-0">
          <DataTableCard
            searchQuery={searchQuery ?? undefined}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search order, invoice, customer or phone..."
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
              <OrderSortControl
                sortField={sortField ?? undefined}
                sortOrder={(sortOrder as 'asc' | 'desc' | undefined) ?? undefined}
                onSortClear={clearSort}
                onSortChange={setSortDirect}
                dateRange={dateRange}
                initialDateRange={initialDateRange}
                onDateRangeChange={setDateRange}
              />
            }
            filterBar={
              <OrderTableToolbar
                status={status}
                onStatusChange={setStatus}
                paymentStatus={filters.paymentStatus as string}
                paymentMethod={filters.paymentMethod as string}
                onPaymentFilterChange={updateFilters}
                source={filters.source as string}
                onSourceChange={(source) => updateFilters({ source })}
                invoiceStatus={filters.invoiceStatus as string}
                onInvoiceStatusChange={(invoiceStatus) => updateFilters({ invoiceStatus })}
                orderCodePrefix={filters.orderCodePrefix as string}
                onOrderCodePrefixChange={(orderCodePrefix) => updateFilters({ orderCodePrefix })}
              />
            }
          />
        </div>
      </div>
    </ListLayOut>
  );
}
