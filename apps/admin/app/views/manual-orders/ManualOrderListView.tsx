'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import {
  useManualOrders,
  useManualOrderStats,
} from '@/app/features/manual-orders/hooks/use-manual-orders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, type ManualOrder, type ManualOrderStatus } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Skeleton } from '@repo/ui/skeleton';
import { Edit, FileCheck2, FilePlus2, FileText, RefreshCw, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { ManualOrderStatusBadge } from './components/ManualOrderStatusBadge';

function money(value: number) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(value || 0);
}

export function ManualOrderListView() {
  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    status,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setStatus,
    handleSort,
  } = useTableControls();

  const debouncedSearch = useDebounce(searchQuery, 500);

  const {
    data,
    isLoading,
    isFetching: isFetchingManualOrders,
    refetch: refetchManualOrders,
  } = useManualOrders({
    page: currentPage,
    limit: pageSize,
    q: debouncedSearch || undefined,
    status: status === 'ALL' ? undefined : (status as ManualOrderStatus),
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
  });

  const {
    data: stats,
    isLoading: isStatsLoading,
    isFetching: isFetchingStats,
    refetch: refetchStats,
  } = useManualOrderStats();

  const isRefreshing = isFetchingManualOrders || isFetchingStats;
  const orders = useMemo<ManualOrder[]>(() => data?.data ?? [], [data?.data]);
  const pagination = data?.pagination;

  const statCards = useMemo(
    () => [
      {
        title: 'Total Manual Orders',
        value: (stats?.total ?? 0).toString(),
        icon: FileText,
        description: money(stats?.total_amount ?? 0),
      },
      {
        title: 'Draft',
        value: (stats?.draft ?? 0).toString(),
        icon: FilePlus2,
        description: money(stats?.draft_amount ?? 0),
      },
      {
        title: 'Submitted',
        value: (stats?.submitted ?? 0).toString(),
        icon: FileCheck2,
        description: money(stats?.submitted_amount ?? 0),
      },
      {
        title: 'Void',
        value: (stats?.void ?? 0).toString(),
        icon: XCircle,
        description: money(stats?.void_amount ?? 0),
      },
    ],
    [stats],
  );

  const columns = useMemo<Column<ManualOrder>[]>(
    () => [
      {
        header: 'Manual Code',
        accessorKey: 'manual_order_code',
        cell: (order) => (
          <Link
            href={`/manual-orders/${order.manual_order_code}`}
            className="font-mono text-sm font-semibold uppercase tracking-wider text-primary hover:underline"
          >
            {order.manual_order_code}
          </Link>
        ),
      },
      {
        header: 'Invoice',
        accessorKey: 'invoice_number',
        cell: (order) => (
          <span className="font-mono text-xs text-muted-foreground">{order.invoice_number}</span>
        ),
      },
      {
        header: 'Customer',
        accessorKey: 'receiver_name',
        cell: (order) => (
          <div className="flex max-w-52 flex-col">
            <span className="truncate text-sm font-semibold capitalize leading-tight">
              {order.receiver_name}
            </span>
            <span className="truncate text-[10px] font-mono leading-tight text-muted-foreground">
              {order.email}
            </span>
          </div>
        ),
      },
      {
        header: 'Status',
        accessorKey: 'status',
        sortable: true,
        cell: (order) => <ManualOrderStatusBadge status={order.status} />,
      },
      {
        header: 'Total',
        accessorKey: 'total_amount',
        sortable: true,
        cell: (order) => (
          <span className="text-sm font-bold tracking-wider text-emerald-600">
            {money(order.total_amount)}
          </span>
        ),
      },
      {
        header: 'Invoice Date',
        accessorKey: 'invoice_date',
        sortable: true,
        cell: (order) => (
          <span className="text-sm font-semibold">
            {formatDate(order.invoice_date, { showTime: false })}
          </span>
        ),
      },
      {
        header: 'Actions',
        className: 'text-right',
        cell: (order) => (
          <Link href={`/manual-orders/${order.manual_order_code}`}>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 rounded-full p-0 transition-all hover:scale-110 hover:bg-muted hover:text-foreground active:scale-95"
            >
              <Edit className="h-4 w-4" />
              <span className="sr-only">Edit manual order</span>
            </Button>
          </Link>
        ),
      },
    ],
    [],
  );

  const renderMobileCard = (order: ManualOrder) => (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/manual-orders/${order.manual_order_code}`}
              className="truncate font-mono text-sm font-semibold uppercase tracking-wider text-primary"
            >
              {order.manual_order_code}
            </Link>
            <p className="mt-1 truncate text-sm font-semibold capitalize">{order.receiver_name}</p>
            <p className="mt-1 truncate text-[11px] font-mono text-muted-foreground">
              {order.email}
            </p>
          </div>
          <ManualOrderStatusBadge status={order.status} />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-muted/40 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Total
            </p>
            <p className="mt-1 text-sm font-bold text-emerald-600">{money(order.total_amount)}</p>
          </div>
          <div className="rounded-lg bg-muted/40 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Invoice
            </p>
            <p className="mt-1 truncate text-xs font-medium">{order.invoice_number}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
        <p className="truncate text-xs text-muted-foreground">
          {formatDate(order.invoice_date, { showTime: false })}
        </p>
        <Link href={`/manual-orders/${order.manual_order_code}`}>
          <Button variant="outline" size="sm" className="h-8 px-3 text-xs">
            <Edit className="mr-1 h-3.5 w-3.5" />
            Edit
          </Button>
        </Link>
      </div>
    </div>
  );

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Manual Orders</h2>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              Create, edit, and export invoice-backed orders for offline customers.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
              disabled={isRefreshing}
              onClick={() => {
                refetchManualOrders();
                refetchStats();
              }}
            >
              <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/manual-orders/create">
              <Button className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto">
                <FilePlus2 className="h-4 w-4" />
                Create Manual Order
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid min-w-0 gap-4 lg:grid-cols-2 xl:grid-cols-4">
          {isStatsLoading
            ? Array.from({ length: 4 }).map((_, index) => (
                <Card key={index} className="min-w-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-4 w-4 rounded-full" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="mb-1 h-8 w-16" />
                    <Skeleton className="h-3 w-24" />
                  </CardContent>
                </Card>
              ))
            : statCards.map((stat) => (
                <Card key={stat.title} className="min-w-0 transition-shadow hover:shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="min-w-0 truncate text-sm font-medium">
                      {stat.title}
                    </CardTitle>
                    <stat.icon className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <p className="mt-1 text-xs text-muted-foreground">{stat.description}</p>
                  </CardContent>
                </Card>
              ))}
        </div>

        <div className="flex min-w-0 flex-col lg:flex-1 lg:min-h-0">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search invoice, code, customer..."
            data={orders}
            columns={columns}
            renderMobileCard={renderMobileCard}
            getRowId={(order) => order.id}
            isLoading={isLoading}
            isFetching={isFetchingManualOrders}
            emptyMessage="No manual orders found."
            sortField={sortField}
            sortOrder={sortOrder}
            onSort={handleSort}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={pagination?.total ?? 0}
            totalPages={pagination?.totalPages ?? 1}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            sortSelect={
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-full md:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All statuses</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="SUBMITTED">Submitted</SelectItem>
                  <SelectItem value="VOID">Void</SelectItem>
                </SelectContent>
              </Select>
            }
          />
        </div>
      </div>
    </ListLayOut>
  );
}
