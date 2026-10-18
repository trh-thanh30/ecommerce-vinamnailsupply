'use client';

import { RefundStatusBadge, RefundTypeBadge } from '@/app/features/orders/components/RefundBadges';
import {
  useConfirmManualRefund,
  useOrderRefundDetail,
  useRetryStripeRefund,
} from '@/app/features/orders/hooks/useOrders';
import {
  formatDate,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  useToast,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import { AlertCircle, ArrowLeft, CheckCircle, Package, RefreshCw, User } from 'lucide-react';
import Link from 'next/link';

export function OrderRefundDetailView({ refund_id }: { refund_id: string }) {
  const { data: refund, isLoading } = useOrderRefundDetail(refund_id);
  const { mutate: confirmRefund, isPending: isConfirming } = useConfirmManualRefund();
  const { mutate: retryStripeRefund, isPending: isRetryingStripe } = useRetryStripeRefund();
  const { success, error } = useToast();
  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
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
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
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
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <h1 className="truncate text-2xl font-semibold uppercase tracking-tighter sm:text-3xl">
                Refund #{refund.order_refund_code}
              </h1>
              <RefundTypeBadge type={refund.refund_type} />
              <RefundStatusBadge status={refund.status} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-muted-foreground">
              <span>Created on {formatDate(refund.created_at, { showTime: true })}</span>

              <span>
                Processed by {refund.processor?.full_name || refund.processor?.email || 'N/A'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
          <p className="text-2xl font-bold text-emerald-600">
            Total Refund: £{Number(refund.refund_amount).toFixed(2)}
          </p>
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

      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Refunded Items
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {refund.items?.length ? (
              <>
                <div className="md:hidden">
                  <div className="divide-y">
                    {refund.items.map((item) => (
                      <div key={item.id} className="space-y-3 p-4">
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-sm font-semibold">
                            {item.order_item?.name ?? item.order_item_id}
                          </p>
                          {item.order_item?.sku ? (
                            <p className="mt-1 font-mono text-xs text-muted-foreground">
                              SKU: {item.order_item.sku}
                            </p>
                          ) : null}
                          {item.reason ? (
                            <p className="mt-2 text-sm text-muted-foreground">{item.reason}</p>
                          ) : null}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                          <div className="rounded-lg bg-muted/40 px-3 py-2">
                            <p className="font-semibold uppercase tracking-widest text-muted-foreground">
                              Quantity
                            </p>
                            <p className="mt-1 font-bold">
                              {item.quantity}
                              {item.order_item ? ` of ${item.order_item.quantity}` : ''}
                            </p>
                          </div>
                          <div className="rounded-lg bg-muted/40 px-3 py-2">
                            <p className="font-semibold uppercase tracking-widest text-muted-foreground">
                              Amount
                            </p>
                            <p className="mt-1 font-bold text-emerald-600">
                              £{Number(item.refund_amount).toFixed(2)}
                            </p>
                          </div>
                          <div className="rounded-lg bg-muted/40 px-3 py-2">
                            <p className="font-semibold uppercase tracking-widest text-muted-foreground">
                              Inventory
                            </p>
                            <p className="mt-1 font-bold">
                              {item.return_to_inventory
                                ? `Restock x${item.restock_quantity}`
                                : 'No restock'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-sm">
                    <thead className="border-b bg-muted/10">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                          Product
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                          Quantity
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                          Amount
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                          Inventory
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {refund.items.map((item) => (
                        <tr key={item.id} className="transition-colors hover:bg-muted/5">
                          <td className="px-6 py-4">
                            <div className="min-w-0">
                              <p className="line-clamp-1 font-semibold">
                                {item.order_item?.name ?? item.order_item_id}
                              </p>
                              {item.order_item?.sku ? (
                                <p className="mt-1 font-mono text-xs text-muted-foreground">
                                  SKU: {item.order_item.sku}
                                </p>
                              ) : null}
                              <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider">
                                {item.order_item?.refund_status &&
                                item.order_item.refund_status !== 'NONE' ? (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                                    {item.order_item.refund_status.replaceAll('_', ' ')}
                                  </span>
                                ) : null}
                                {item.order_item?.fulfillment_status ? (
                                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-zinc-700">
                                    {item.order_item.fulfillment_status.replaceAll('_', ' ')}
                                  </span>
                                ) : null}
                              </div>
                              {item.reason ? (
                                <p className="mt-2 text-xs text-muted-foreground">{item.reason}</p>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center font-semibold">
                            {item.quantity}
                            {item.order_item ? (
                              <p className="mt-1 text-xs font-medium text-muted-foreground">
                                of {item.order_item.quantity}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-emerald-600">
                            £{Number(item.refund_amount).toFixed(2)}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold">
                            {item.return_to_inventory
                              ? `Restock x${item.restock_quantity}`
                              : 'No restock'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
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
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Order Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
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
                    ? `£${Number(refund.order.total_amount).toFixed(2)}`
                    : 'N/A'
                }
              />

              <SummaryRow
                label="Total amount refunded"
                value={`£${Number(refund.refund_amount).toFixed(2)}`}
                valueClassName="text-green-500"
                isLast
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Refund Reason</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
            {refund.reason}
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
    <Link href={href} className={cn('font-semibold text-primary hover:underline', valueClassName)}>
      {value}
    </Link>
  ) : (
    <p className={cn('wrap-break-word font-semibold', valueClassName)}>{value}</p>
  );

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 py-3',
        !isLast && 'border-b border-gray-200',
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      <div className="text-right">{content}</div>
    </div>
  );
}
