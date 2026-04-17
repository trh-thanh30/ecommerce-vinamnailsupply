'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useOrders } from '@/app/features/orders/hooks/useOrders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, type Order, type OrderStatus } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Eye, RefreshCw, X, ArrowUpDown } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { OrderStats } from '../../features/orders/components/OrderStats';
import { OrderStatusBadge } from '../../features/orders/components/OrderStatusBadge';
import {
  getLatestPayment,
  getPaymentMethodLabel,
  PaymentStatusBadge,
} from '../../features/orders/components/PaymentMeta';
import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';

// --- Order List View ---
export function OrderListView() {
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
  } = useTableControls();

  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data, isLoading, isFetching } = useOrders({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
    status: status === 'ALL' ? undefined : (status as OrderStatus),
    startDate: dateRange?.from || undefined,
    endDate: dateRange?.to || undefined,
    ...filters,
  });

  const orders = useMemo(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.meta?.pagination?.total ?? 0;
  const totalPages = data?.meta?.pagination?.totalPages ?? 1;

  const columns: Column<Order>[] = [
    {
      header: 'Order Code',
      accessorKey: 'order_code',
      cell: (order) => (
        <span className="font-semibold text-primary font-mono text-sm tracking-wider uppercase whitespace-nowrap">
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
            <span className="text-[10px] text-muted-foreground font-bold py-0.5 opacity-70">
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
            className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary rounded-full transition-all hover:scale-110 active:scale-95"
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
            <h2 className="text-3xl font-semibold tracking-tight">Orders</h2>
            <p className="text-sm text-muted-foreground mt-1 font-medium">
              Manage and track all customer orders from this central dashboard.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className={cn(
                'h-9 border-dashed font-semibold transition-all hover:border-solid hover:bg-accent/50',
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

        <div className="space-y-4">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Quick search..."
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
            sortSelect={
              <div className="flex items-center gap-2">
                {/* Sort Select */}
                <Select
                  value={sortField && sortOrder ? `${sortField}__${sortOrder}` : 'none'}
                  onValueChange={(val) => {
                    if (val === 'none') {
                      clearSort();
                    } else {
                      const [field, order] = val.split('__');
                      if (field) setSortDirect(field, (order ?? 'desc') as 'asc' | 'desc');
                    }
                  }}
                >
                  <SelectTrigger className="h-9 w-[190px] text-xs font-semibold gap-1.5">
                    <ArrowUpDown className="h-3 w-3 text-muted-foreground shrink-0" />
                    <SelectValue placeholder="Sort by..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none" className="text-xs font-medium text-muted-foreground">
                      Default order
                    </SelectItem>
                    <SelectItem value="created_at__desc" className="text-xs font-medium">
                      📅 Date — Newest first
                    </SelectItem>
                    <SelectItem value="created_at__asc" className="text-xs font-medium">
                      📅 Date — Oldest first
                    </SelectItem>
                    <SelectItem value="total_amount__desc" className="text-xs font-medium">
                      💰 Total — High to Low
                    </SelectItem>
                    <SelectItem value="total_amount__asc" className="text-xs font-medium">
                      💰 Total — Low to High
                    </SelectItem>
                    <SelectItem value="items__desc" className="text-xs font-medium">
                      📦 Items — Most first
                    </SelectItem>
                    <SelectItem value="items__asc" className="text-xs font-medium">
                      📦 Items — Fewest first
                    </SelectItem>
                  </SelectContent>
                </Select>

                {/* Clear Sort Button */}
                {sortField && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-dashed transition-all"
                    onClick={clearSort}
                    title="Clear sort"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}

                {/* Separator */}
                <div className="w-px h-6 bg-border" />

                {/* Status Filter Select */}
                <div className="flex items-center gap-1">
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="h-9 w-[170px] text-xs font-semibold">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs font-medium">
                        All Statuses
                      </SelectItem>
                      <SelectItem value="PENDING" className="text-xs font-medium">
                        🕐 Pending
                      </SelectItem>
                      <SelectItem value="CONFIRMED" className="text-xs font-medium">
                        ✅ Confirmed
                      </SelectItem>
                      <SelectItem value="PROCESSING" className="text-xs font-medium">
                        ⚙️ Processing
                      </SelectItem>
                      <SelectItem value="SHIPPING" className="text-xs font-medium">
                        🚚 Shipping
                      </SelectItem>
                      <SelectItem value="DELIVERED" className="text-xs font-medium">
                        📬 Delivered
                      </SelectItem>
                      <SelectItem value="CANCELLED" className="text-xs font-medium">
                        ❌ Cancelled
                      </SelectItem>
                      <SelectItem value="REFUNDED" className="text-xs font-medium">
                        ↩️ Refunded
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {status !== 'ALL' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-dashed transition-all"
                      onClick={() => setStatus('ALL')}
                      title="Clear status filter"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                {/* Payment Filter Select */}
                <div className="flex items-center gap-1">
                  <Select
                    value={
                      filters.paymentStatus
                        ? `status__${filters.paymentStatus}`
                        : filters.paymentMethod
                          ? `method__${filters.paymentMethod}`
                          : 'ALL'
                    }
                    onValueChange={(val) => {
                      if (val === 'ALL') {
                        setFilters((prev) => ({
                          ...prev,
                          paymentStatus: undefined,
                          paymentMethod: undefined,
                        }));
                      } else if (val.startsWith('status__')) {
                        const ps = val.replace('status__', '');
                        setFilters((prev) => ({
                          ...prev,
                          paymentStatus: ps,
                          paymentMethod: undefined,
                        }));
                      } else if (val.startsWith('method__')) {
                        const pm = val.replace('method__', '');
                        setFilters((prev) => ({
                          ...prev,
                          paymentMethod: pm,
                          paymentStatus: undefined,
                        }));
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 w-[170px] text-xs font-semibold">
                      <SelectValue placeholder="All Payments" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL" className="text-xs font-medium">
                        All Payments
                      </SelectItem>
                      <SelectItem value="status__PAID" className="text-xs font-medium">
                        💳 Paid
                      </SelectItem>
                      <SelectItem value="status__PENDING" className="text-xs font-medium">
                        ⏳ Unpaid / Pending
                      </SelectItem>
                      <SelectItem value="method__STRIPE" className="text-xs font-medium">
                        🔵 Stripe / Card
                      </SelectItem>
                      <SelectItem value="method__CASH_ON_DELIVERY" className="text-xs font-medium">
                        💵 Cash on Delivery
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {!!(filters.paymentStatus || filters.paymentMethod) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-dashed transition-all"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          paymentStatus: undefined,
                          paymentMethod: undefined,
                        }))
                      }
                      title="Clear payment filter"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                {/* Separator */}
                <div className="w-px h-6 bg-border" />

                {/* Date Range Picker */}
                <div className="flex items-center gap-1">
                  <DatePickerWithRange
                    date={{
                      from: dateRange?.from ? new Date(dateRange.from) : undefined,
                      to: dateRange?.to ? new Date(dateRange.to) : undefined,
                    }}
                    setDate={(date) =>
                      setDateRange(
                        date
                          ? {
                              from: date.from ? date.from.toISOString() : undefined,
                              to: date.to ? date.to.toISOString() : undefined,
                            }
                          : undefined,
                      )
                    }
                    disabled={{ after: new Date() }}
                  />
                  {(dateRange?.from || dateRange?.to) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 border border-dashed transition-all"
                      onClick={() => setDateRange(undefined)}
                      title="Clear date range"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            }
          />
        </div>
      </div>
    </ListLayOut>
  );
}
