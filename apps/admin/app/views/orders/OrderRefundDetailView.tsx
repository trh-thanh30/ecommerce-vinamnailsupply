'use client';

import { DataTable, type Column } from '@/app/components/data-table/data-table';
import { getRefundStatusLabel } from '@/app/features/orders/components/RefundBadges';
import {
  useConfirmManualRefund,
  useOrderRefundDetail,
  useRetryStripeRefund,
} from '@/app/features/orders/hooks/useOrders';
import {
  formatCurrency,
  formatDate,
  STORE_TIME_ZONE,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  useToast,
  type OrderRefundStatus,
  type OrderRefundItem,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  ChevronDown,
  MessageSquare,
  Package,
  RefreshCw,
  User,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useId, useState } from 'react';

const refundDetailDateFormatter = new Intl.DateTimeFormat('en-GB', {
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

function formatItemStatus(status?: string | null) {
  if (!status || status === 'NONE') return '—';
  const label = status.toLowerCase().replaceAll('_', ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const refundedItemColumns: Column<OrderRefundItem>[] = [
  {
    header: 'Product',
    accessorKey: 'order_item.name',
    cell: (item) => (
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-muted/20">
          {item.order_item?.image_url ? (
            <Image
              src={item.order_item.image_url}
              alt={item.order_item.name}
              fill
              className="object-contain"
              sizes="40px"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Package className="h-5 w-5 text-muted-foreground/60" aria-hidden="true" />
            </div>
          )}
        </div>
        <span
          className="block max-w-72 truncate text-sm font-medium"
          title={item.order_item?.name ?? item.order_item_id}
        >
          {item.order_item?.name ?? item.order_item_id}
        </span>
      </div>
    ),
  },
  {
    header: 'SKU',
    accessorKey: 'order_item.sku',
    cell: (item) => (
      <span className="text-xs text-muted-foreground">{item.order_item?.sku || '—'}</span>
    ),
  },
  {
    header: 'Quantity',
    accessorKey: 'quantity',
    className: 'text-center',
    cell: (item) => (
      <span className="text-sm font-medium tabular-nums">
        {item.quantity}
        {item.order_item ? ` of ${item.order_item.quantity}` : ''}
      </span>
    ),
  },
  {
    header: 'Amount',
    accessorKey: 'refund_amount',
    className: 'text-right',
    cell: (item) => (
      <span className="text-sm font-semibold tabular-nums">
        {formatCurrency(item.refund_amount)}
      </span>
    ),
  },
  {
    header: 'Refund',
    accessorKey: 'order_item.refund_status',
    cell: (item) => (
      <span className="text-xs text-muted-foreground">
        {formatItemStatus(item.order_item?.refund_status)}
      </span>
    ),
  },
  {
    header: 'Fulfillment',
    accessorKey: 'order_item.fulfillment_status',
    cell: (item) => (
      <span className="text-xs text-muted-foreground">
        {formatItemStatus(item.order_item?.fulfillment_status)}
      </span>
    ),
  },
  {
    header: 'Inventory',
    accessorKey: 'return_to_inventory',
    cell: (item) => (
      <span className="text-xs font-medium">
        {item.return_to_inventory ? `Restock x${item.restock_quantity}` : 'No restock'}
      </span>
    ),
  },
  {
    header: 'Reason',
    accessorKey: 'reason',
    cell: (item) => (
      <span
        className="block max-w-64 truncate text-xs text-muted-foreground"
        title={item.reason || ''}
      >
        {item.reason || '—'}
      </span>
    ),
  },
];

export function OrderRefundDetailView({ refund_id }: { refund_id: string }) {
  const [isItemsExpanded, setIsItemsExpanded] = useState(true);
  const refundedItemsContentId = useId();
  const { data: refund, isLoading } = useOrderRefundDetail(refund_id);
  const { mutate: confirmRefund, isPending: isConfirming } = useConfirmManualRefund();
  const { mutate: retryStripeRefund, isPending: isRetryingStripe } = useRetryStripeRefund();
  const { success, error } = useToast();
  if (isLoading) {
    return (
      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-4 pb-10 sm:space-y-6">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (!refund) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-muted-foreground">
        <AlertCircle className="h-12 w-12 text-destructive/50" />
        <p className="text-lg font-medium">Refund not found.</p>
        <Link href="/order-refunds">
          <Button variant="outline">Back to Refunds</Button>
        </Link>
      </div>
    );
  }

  const canRetryStripeRefund =
    refund.payment?.payment_method === 'STRIPE' &&
    !refund.stripe_refund_id &&
    (refund.status === 'PENDING' || refund.status === 'FAILED');

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-4 pb-10 sm:space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
          >
            <Link href="/order-refunds">
              <ArrowLeft className="h-4 w-4" />
              Back to refunds
            </Link>
          </Button>
          <div className="w-full min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl [overflow-wrap:anywhere]">
              Refund #{refund.order_refund_code}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span>{refund.refund_type === 'FULL' ? 'Full refund' : 'Partial refund'}</span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    refundStatusDotClasses[refund.status] ?? 'bg-zinc-400',
                  )}
                />
                {getRefundStatusLabel(refund.status)}
              </span>
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Created</dt>
                <dd className="text-xs font-medium leading-5">
                  <time
                    dateTime={new Date(refund.created_at).toISOString()}
                    title={formatDate(refund.created_at, { showTime: true })}
                  >
                    {refundDetailDateFormatter.format(new Date(refund.created_at))}
                  </time>
                </dd>
              </div>
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Processed by</dt>
                <dd className="text-xs font-medium leading-5 [overflow-wrap:anywhere]">
                  {refund.processor?.full_name || refund.processor?.email || 'N/A'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
        <div className="flex min-w-0 flex-col items-stretch gap-3 lg:items-end">
          <dl className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Total refund</dt>
            <dd className="text-2xl font-semibold tabular-nums [overflow-wrap:anywhere]">
              {formatCurrency(refund.refund_amount)}
            </dd>
          </dl>
          {refund.status === 'MANUAL_REVIEW' && (
            <Button
              size="sm"
              variant="default"
              disabled={isConfirming}
              onClick={() => {
                confirmRefund(refund.id, {
                  onSuccess: () => success('Refund manually confirmed'),
                  onError: (err) =>
                    error(err instanceof Error ? err.message : 'Failed to confirm refund'),
                });
              }}
            >
              <CheckCircle className="mr-2 h-4 w-4" />
              Confirm Offline Refund
            </Button>
          )}
          {canRetryStripeRefund && (
            <Button
              size="sm"
              variant="outline"
              disabled={isRetryingStripe}
              onClick={() => {
                retryStripeRefund(refund.order_refund_code, {
                  onSuccess: () => success('Stripe refund retry queued'),
                  onError: (err) =>
                    error(err instanceof Error ? err.message : 'Failed to retry Stripe refund'),
                });
              }}
            >
              <RefreshCw className={cn('mr-2 h-4 w-4', isRetryingStripe && 'animate-spin')} />
              Retry Stripe Refund
            </Button>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
        <Card className="min-w-0 overflow-hidden border-border/70 shadow-none">
          <CardHeader className="border-b p-0 md:p-0">
            <CardTitle className="text-xl font-semibold uppercase tracking-tight">
              <button
                type="button"
                aria-expanded={isItemsExpanded}
                aria-controls={refundedItemsContentId}
                disabled={!refund.items?.length}
                onClick={() => setIsItemsExpanded((previous) => !previous)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left uppercase focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary md:hidden"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Package className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  Refunded Items ({refund.items?.length ?? 0})
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none',
                    isItemsExpanded && 'rotate-180',
                  )}
                />
              </button>
              <span className="hidden items-center gap-2 px-6 py-4 md:flex">
                <Package className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                Refunded Items ({refund.items?.length ?? 0})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {refund.items?.length ? (
              <>
                <div
                  id={refundedItemsContentId}
                  aria-hidden={!isItemsExpanded}
                  inert={!isItemsExpanded}
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-200 ease-in-out motion-reduce:transition-none md:hidden',
                    isItemsExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="max-h-[70dvh] overflow-y-auto">
                      <div className="divide-y">
                        {refund.items.map((item) => (
                          <article key={item.id} className="min-w-0 overflow-hidden">
                            <div className="relative aspect-square w-full overflow-hidden bg-muted/20">
                              {item.order_item?.image_url ? (
                                <Image
                                  src={item.order_item.image_url}
                                  alt={item.order_item.name}
                                  fill
                                  className="object-contain"
                                  sizes="(max-width: 767px) 100vw, 320px"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center">
                                  <Package
                                    className="h-12 w-12 text-muted-foreground/60"
                                    aria-hidden="true"
                                  />
                                </div>
                              )}
                            </div>
                            <dl className="min-w-0 space-y-3 p-3">
                              <div className="min-w-0 space-y-1">
                                <dt className="text-xs text-muted-foreground">Product name</dt>
                                <dd className="text-sm font-semibold leading-5 [overflow-wrap:anywhere]">
                                  {item.order_item?.name ?? item.order_item_id}
                                </dd>
                              </div>
                              <div className="min-w-0 space-y-1">
                                <dt className="text-xs text-muted-foreground">SKU</dt>
                                <dd className="text-xs font-medium [overflow-wrap:anywhere]">
                                  {item.order_item?.sku || 'N/A'}
                                </dd>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="min-w-0 space-y-1">
                                  <dt className="text-xs text-muted-foreground">Quantity</dt>
                                  <dd className="text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">
                                    {item.quantity}
                                    {item.order_item ? ` of ${item.order_item.quantity}` : ''}
                                  </dd>
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <dt className="text-xs text-muted-foreground">Amount</dt>
                                  <dd className="text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">
                                    {formatCurrency(item.refund_amount)}
                                  </dd>
                                </div>
                                <div className="col-span-2 min-w-0 space-y-1">
                                  <dt className="text-xs text-muted-foreground">Inventory</dt>
                                  <dd className="text-xs font-medium leading-5">
                                    {item.return_to_inventory
                                      ? `Restock x${item.restock_quantity}`
                                      : 'No restock'}
                                  </dd>
                                </div>
                              </div>
                              {item.reason ? (
                                <div className="min-w-0 space-y-1">
                                  <dt className="text-xs text-muted-foreground">Reason</dt>
                                  <dd className="whitespace-pre-wrap text-xs leading-5 [overflow-wrap:anywhere]">
                                    {item.reason}
                                  </dd>
                                </div>
                              ) : null}
                            </dl>
                          </article>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="hidden max-h-[70dvh] overflow-auto md:block">
                  <DataTable
                    data={refund.items}
                    columns={refundedItemColumns}
                    getRowId={(item) => item.id}
                    totalPages={0}
                  />
                </div>
              </>
            ) : (
              <p className="m-4 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No refund items recorded.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="min-w-0 overflow-hidden border-border/70 shadow-none">
            <CardHeader className="border-b px-4 py-4 md:px-6 md:py-4">
              <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
                <User className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                Order Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 pb-0 pt-0 text-sm sm:px-4">
              <SummaryRow
                label="Order Code"
                value={
                  refund.order ? `#${resolveOrderDisplayNumber(refund.order)}` : refund.order_id
                }
                href={refund.order?.order_code ? `/orders/${refund.order.order_code}` : undefined}
              />
              <SummaryRow
                label="Invoice Number"
                value={resolveInvoiceNumber(refund.order?.invoice_number)}
              />
              <SummaryRow label="Name" value={refund.order?.receiver_name ?? 'N/A'} />
              <SummaryRow label="Phone" value={refund.order?.receiver_phone ?? 'N/A'} />
              <SummaryRow
                label="Order Total"
                value={
                  refund.order?.total_amount !== undefined
                    ? formatCurrency(refund.order.total_amount)
                    : 'N/A'
                }
              />

              <SummaryRow
                label="Total amount refunded"
                value={formatCurrency(refund.refund_amount)}
                isLast
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="min-w-0 overflow-hidden border-border/70 shadow-none">
        <CardHeader className="border-b px-4 py-4 md:px-6 md:py-4">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
            <MessageSquare className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            Refund Reason
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4">
          <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
            {refund.reason || '—'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryRow({
  href,
  isLast,
  label,
  value,
  valueClassName,
}: {
  href?: string;
  isLast?: boolean;
  label: string;
  value: string;
  valueClassName?: string;
}) {
  const content = href ? (
    <Link
      href={href}
      className={cn(
        'font-medium hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]',
        valueClassName,
      )}
    >
      {value}
    </Link>
  ) : (
    <p className={cn('font-medium [overflow-wrap:anywhere]', valueClassName)}>{value}</p>
  );

  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-1 py-3 sm:grid-cols-2 sm:gap-4',
        !isLast && 'border-b border-gray-200',
      )}
    >
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="min-w-0 text-sm sm:text-right">{content}</div>
    </div>
  );
}
