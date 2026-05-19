'use client';

import { RefundStatusBadge, RefundTypeBadge } from '@/app/features/orders/components/RefundBadges';
import {
  useConfirmManualRefund,
  useOrderRefundDetail,
} from '@/app/features/orders/hooks/useOrders';
import { formatDate, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  CreditCard,
  Package,
  ReceiptText,
  User,
} from 'lucide-react';
import Link from 'next/link';

export function OrderRefundDetailView({ refund_id }: { refund_id: string }) {
  const { data: refund, isLoading } = useOrderRefundDetail(refund_id);
  const { mutate: confirmRefund, isPending: isConfirming } = useConfirmManualRefund();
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
        <Link href="/invoice/order-refunds">
          <Button variant="outline">Back to Refunds</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/invoice/order-refunds">
          <Button variant="ghost" size="sm" className="gap-2 pl-0">
            <ArrowLeft className="h-4 w-4" />
            Back to Refunds
          </Button>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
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
          <RefundTypeBadge type={refund.refund_type} />
          <RefundStatusBadge status={refund.status} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5" />
            Refund Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <SummaryItem label="Refund Code" value={`#${refund.order_refund_code}`} />
          <SummaryItem
            label="Order"
            value={refund.order?.order_code ? `#${refund.order.order_code}` : refund.order_id}
            href={refund.order?.order_code ? `/orders/${refund.order.order_code}` : undefined}
          />
          <SummaryItem label="Amount" value={`£${Number(refund.refund_amount).toFixed(2)}`} />
          <SummaryItem label="Created" value={formatDate(refund.created_at, { showTime: true })} />
          <SummaryItem label="Stripe Refund" value={refund.stripe_refund_id ?? 'N/A'} />
          <SummaryItem label="Failure Reason" value={refund.failure_reason ?? 'N/A'} />
          <SummaryItem
            label="Processed By"
            value={refund.processor?.full_name || refund.processor?.email || 'N/A'}
          />
          <SummaryItem label="Updated" value={formatDate(refund.updated_at, { showTime: true })} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Refunded Items
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {refund.items?.length ? (
              refund.items.map((item) => (
                <div
                  key={item.id}
                  className="grid gap-3 rounded-lg border p-4 sm:grid-cols-[minmax(0,1fr)_90px_110px]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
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
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Qty
                    </p>
                    <p className="mt-1 font-semibold">{item.quantity}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Amount
                    </p>
                    <p className="mt-1 font-semibold text-emerald-600">
                      £{Number(item.refund_amount).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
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
            <CardContent className="space-y-3 text-sm">
              <SummaryItem label="Name" value={refund.order?.receiver_name ?? 'N/A'} compact />
              <SummaryItem label="Phone" value={refund.order?.receiver_phone ?? 'N/A'} compact />
              <SummaryItem
                label="Order Total"
                value={
                  refund.order?.total_amount !== undefined
                    ? `£${Number(refund.order.total_amount).toFixed(2)}`
                    : 'N/A'
                }
                compact
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <SummaryItem label="Method" value={refund.payment?.payment_method ?? 'N/A'} compact />
              <SummaryItem label="Status" value={refund.payment?.status ?? 'N/A'} compact />
              <SummaryItem
                label="Payment Amount"
                value={
                  refund.payment?.amount !== undefined
                    ? `£${Number(refund.payment.amount).toFixed(2)}`
                    : 'N/A'
                }
                compact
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

function SummaryItem({
  compact,
  href,
  label,
  value,
}: {
  compact?: boolean;
  href?: string;
  label: string;
  value: string;
}) {
  const content = href ? (
    <Link href={href} className="font-semibold text-primary hover:underline">
      {value}
    </Link>
  ) : (
    <p className="wrap-break-word font-semibold">{value}</p>
  );

  return (
    <div className={compact ? 'space-y-1' : 'space-y-1 rounded-lg border bg-muted/20 p-3'}>
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
      {content}
    </div>
  );
}
