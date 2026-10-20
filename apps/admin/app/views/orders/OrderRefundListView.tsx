'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import {
  getRefundStatusLabel,
  RefundStatusBadge,
  RefundTypeBadge,
} from '@/app/features/orders/components/RefundBadges';
import { OrderRefundStats } from '@/app/features/orders/components/OrderRefundStats';
import { useOrderRefundList } from '@/app/features/orders/hooks/useOrders';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import {
  formatCurrency,
  formatDate,
  STORE_TIME_ZONE,
  OrderRefundStatus,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  type OrderRefund,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Plus,
  RefreshCw,
  Settings2,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

const refundCreatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: STORE_TIME_ZONE,
});

const refundStatusDotClasses: Record<OrderRefundStatus, string> = {
  PENDING: 'bg-amber-500',
  PROCESSING: 'bg-sky-500',
  MANUAL_REVIEW: 'bg-amber-500',
  COMPLETED: 'bg-emerald-500',
  FAILED: 'bg-red-500',
};

export function OrderRefundListView() {
  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    handleSort,
    resetAll,
    status,
    setStatus,
  } = useTableControls({
    initialSort: { field: 'created_at', order: 'desc' },
  });
  const debouncedSearch = useDebounce(searchQuery, 500);
  const { data, isLoading, isFetching } = useOrderRefundList({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
    status: status === 'ALL' ? undefined : (status as OrderRefundStatus),
  });
  const refunds = useMemo(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;

  const columns: Column<OrderRefund>[] = [
    {
      header: 'Refund Code',
      accessorKey: 'order_refund_code',
      cell: (refund) => (
        <Link
          href={`/order-refunds/${refund.order_refund_code}`}
          className="font-mono text-sm font-semibold text-primary hover:underline"
        >
          #{refund.order_refund_code}
        </Link>
      ),
    },
    {
      header: 'Order',
      accessorKey: 'order.order_code',
      cell: (refund) => (
        <Link
          href={`/orders/${refund.order?.order_code}`}
          className="font-mono text-sm font-semibold text-primary hover:underline"
        >
          #{refund.order ? resolveOrderDisplayNumber(refund.order) : refund.order_id}
        </Link>
      ),
    },
    {
      header: 'Invoice Number',
      accessorKey: 'order.invoice_number',
      cell: (refund) => (
        <span
          className="inline-block max-w-40 truncate align-bottom font-mono text-sm font-semibold uppercase"
          title={resolveInvoiceNumber(refund.order?.invoice_number)}
        >
          {resolveInvoiceNumber(refund.order?.invoice_number)}
        </span>
      ),
    },
    {
      header: 'Refund Type',
      accessorKey: 'refund_type',
      sortable: true,
      cell: (refund) => <RefundTypeBadge type={refund.refund_type} />,
    },
    {
      header: 'Amount',
      accessorKey: 'refund_amount',
      sortable: true,
      cell: (refund) => (
        <span className="font-semibold text-emerald-600">
          £{Number(refund.refund_amount).toFixed(2)}
        </span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      sortable: true,
      cell: (refund) => <RefundStatusBadge status={refund.status} />,
    },
    {
      header: 'Reason',
      accessorKey: 'reason',
      cell: (refund) => (
        <span className="line-clamp-2 max-w-72 text-sm text-muted-foreground">{refund.reason}</span>
      ),
    },
    {
      header: 'Created',
      accessorKey: 'created_at',
      sortable: true,
      cell: (refund) => (
        <span className="text-sm font-medium">
          {formatDate(refund.created_at, { showTime: true })}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (refund) => (
        <Link href={`/order-refunds/${refund.order_refund_code}`}>
          <Button variant="ghost" size="sm" className="h-8 w-8 rounded-full p-0">
            <Eye className="h-4 w-4" />
            <span className="sr-only">Details</span>
          </Button>
        </Link>
      ),
    },
  ];

  const renderMobileCard = (refund: OrderRefund) => (
    <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
      <dl className="space-y-3 p-3">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Refund</dt>
          <dd>
            <Link
              href={`/order-refunds/${refund.order_refund_code}`}
              className="text-sm font-semibold leading-5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]"
            >
              #{refund.order_refund_code}
            </Link>
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Order</dt>
          <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
            {refund.order?.order_code ? (
              <Link
                href={`/orders/${refund.order.order_code}`}
                className="hover:underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                #{resolveOrderDisplayNumber(refund.order)}
              </Link>
            ) : (
              <>#{refund.order_id}</>
            )}
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Invoice</dt>
          <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
            {resolveInvoiceNumber(refund.order?.invoice_number)}
          </dd>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Amount</dt>
            <dd className="text-base font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">
              {formatCurrency(refund.refund_amount)}
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Refund type</dt>
            <dd className="text-xs font-medium leading-5 text-foreground">
              {refund.refund_type === 'FULL' ? 'Full refund' : 'Partial refund'}
            </dd>
          </div>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Created</dt>
          <dd className="text-xs font-medium leading-5 text-foreground">
            <time
              dateTime={new Date(refund.created_at).toISOString()}
              title={formatDate(refund.created_at, { showTime: true })}
            >
              {refundCreatedDateFormatter.format(new Date(refund.created_at))}
            </time>
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Reason</dt>
          <dd className="whitespace-pre-wrap text-xs leading-5 text-foreground [overflow-wrap:anywhere]">
            {refund.reason || '—'}
          </dd>
        </div>
      </dl>
      <div className="flex items-center gap-2 border-t border-border/70 px-3 py-3">
        <p className="mr-auto inline-flex min-w-0 items-start gap-1.5 text-xs font-normal leading-5 text-muted-foreground">
          <span
            aria-hidden="true"
            className={cn(
              'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
              refundStatusDotClasses[refund.status] ?? 'bg-zinc-400',
            )}
          />
          {getRefundStatusLabel(refund.status)}
        </p>
        <Button asChild variant="ghost" size="sm" className="h-10 shrink-0 gap-2 px-3">
          <Link href={`/order-refunds/${refund.order_refund_code}`}>
            <Eye className="h-4 w-4" />
            Details
          </Link>
        </Button>
      </div>
    </article>
  );

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Order Refunds</h2>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              List all order refunds and open refund details.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link href="/order-refunds/create">
              <Button size="sm" className="h-9 w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Create Refund
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                'h-9 w-full border-dashed font-semibold sm:w-auto',
                isFetching && 'bg-accent',
              )}
              disabled={isFetching}
              onClick={() => resetAll()}
            >
              <RefreshCw className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')} />
              Reset & Sync
            </Button>
          </div>
        </div>

        <OrderRefundStats />

        <DataTableCard
          searchQuery={searchQuery ?? undefined}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search refund code, order code, customer, reason..."
          data={refunds}
          columns={columns}
          renderMobileCard={renderMobileCard}
          getRowId={(refund) => refund.id}
          isLoading={isLoading}
          isFetching={isFetching}
          emptyMessage="No refunds found."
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
            <>
              <div className="flex min-w-0 items-center gap-1">
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="h-9 w-full text-xs font-semibold sm:w-46.25">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      value="ALL"
                      className="text-xs font-medium text-muted-foreground italic"
                    >
                      All Statuses
                    </SelectItem>
                    <SelectItem value="PENDING" className="text-xs font-medium">
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Refund requested</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="PROCESSING" className="text-xs font-medium">
                      <div className="flex items-center gap-2 text-info">
                        <Settings2 className="h-3.5 w-3.5 animate-spin-slow" />
                        <span>Refund processing</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="MANUAL_REVIEW" className="text-xs font-medium">
                      <div className="flex items-center gap-2 text-warning">
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>Awaiting manual confirmation</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="COMPLETED" className="text-xs font-medium">
                      <div className="flex items-center gap-2 text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Refund completed</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="FAILED" className="text-xs font-medium">
                      <div className="flex items-center gap-2 text-error">
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Refund failed</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                {status !== 'ALL' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 border border-dashed p-0 text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setStatus('ALL')}
                    title="Clear status filter"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </>
          }
        />
      </div>
    </ListLayOut>
  );
}
