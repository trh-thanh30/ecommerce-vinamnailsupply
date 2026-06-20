import { getRefundStatusLabel } from '@/app/features/orders/components/RefundBadges';
import { formatDate, type OrderRefund } from '@repo/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { RotateCcw } from 'lucide-react';
import Link from 'next/link';

export function OrderRefundHistoryCard({ refunds }: { refunds: OrderRefund[] }) {
  return (
    <Card className="rounded-2xl border-none shadow-xl shadow-gray-200/50">
      <CardHeader className="border-b py-4">
        <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
          <RotateCcw className="h-4 w-4 text-primary" />
          Refund History
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {refunds.length > 0 ? (
          <div className="divide-y divide-border">
            {refunds.map((refund) => (
              <Link
                key={refund.id}
                href={`/order-refunds/${refund.order_refund_code}`}
                className="block py-4 transition-colors first:pt-0 last:pb-0 hover:bg-muted/20 sm:px-2"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-zinc-100 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-700">
                        #{refund.order_refund_code}
                      </span>
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                        {refund.refund_type === 'FULL' ? 'Full Refund' : 'Partial Refund'}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        {getRefundStatusLabel(refund.status)}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-gray-800">{refund.reason}</p>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">
                      {formatDate(refund.created_at, { showTime: true })}
                    </p>
                  </div>
                  <p className="text-lg font-bold text-emerald-600">
                    £
                    {Number(refund.refund_amount).toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
                {refund.items?.length ? (
                  <div className="mt-4 space-y-2 border-t pt-3">
                    {refund.items.map((refundItem) => (
                      <div
                        key={refundItem.id}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="line-clamp-1 font-semibold text-gray-700">
                          {refundItem.order_item?.name || refundItem.order_item_id}
                        </span>
                        <span className="shrink-0 font-bold text-gray-600">
                          x{refundItem.quantity} · £
                          {Number(refundItem.refund_amount).toLocaleString(undefined, {
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm font-medium text-muted-foreground">
            No refund has been recorded for this order.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
