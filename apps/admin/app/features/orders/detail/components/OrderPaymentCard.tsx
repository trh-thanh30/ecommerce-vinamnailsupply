'use client';

import {
  getPaymentMethodLabel,
  PaymentMethodBadge,
  PaymentStatusBadge,
} from '@/app/features/orders/components/PaymentMeta';
import { usePaymentLinkCooldown } from '@/app/features/orders/detail/hooks/usePaymentLinkCooldown';
import { formatCountdown } from '@/app/features/orders/detail/payment-link-countdown';
import { formatGBP, type Order, type PaymentStatus, type PaymentSummary } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { BanknoteIcon, Copy, CreditCard, ExternalLink, RefreshCw } from 'lucide-react';

export function OrderPaymentCard({
  order,
  paymentSummary,
  vatAmount,
  showVat,
  vatLabel,
  canConfirmPayment,
  canConfirmStripePayment,
  canMarkPaymentPending,
  canMarkPaymentFailed,
  isUpdatingPayment,
  isCreatingPaymentLink,
  onOpenConfirmPayment,
  onPaymentStatusChange,
  onCreatePaymentLink,
  onCopyPaymentLink,
}: {
  order: Order;
  paymentSummary: PaymentSummary;
  vatAmount: number;
  showVat: boolean;
  vatLabel: string;
  canConfirmPayment: boolean;
  canConfirmStripePayment: boolean;
  canMarkPaymentPending: boolean;
  canMarkPaymentFailed: boolean;
  isUpdatingPayment: boolean;
  isCreatingPaymentLink: boolean;
  onOpenConfirmPayment: () => void;
  onPaymentStatusChange: (paymentStatus: PaymentStatus) => void;
  onCreatePaymentLink: () => void;
  onCopyPaymentLink: (paymentLinkUrl: string) => void;
}) {
  const latestPayment = order.payments?.find((payment) => payment.status !== 'DUPLICATE');
  const paymentLinkCooldown = usePaymentLinkCooldown(latestPayment);
  const isStripePayablePayment =
    latestPayment?.payment_method === 'STRIPE' &&
    (latestPayment.status === 'PENDING' || latestPayment.status === 'FAILED');
  const paymentLinkUrl = latestPayment?.payment_link_url || '';
  const paymentLinkExpiresAt = latestPayment?.payment_link_expires_at
    ? new Date(latestPayment.payment_link_expires_at)
    : null;
  const isPaymentLinkExpired =
    Boolean(paymentLinkExpiresAt) && paymentLinkExpiresAt!.getTime() <= Date.now();

  return (
    <Card className="rounded-2xl border-none shadow-xl shadow-gray-200/50">
      <CardHeader className="border-b py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
            <CreditCard className="h-4 w-4 text-primary" />
            Payment
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <PaymentStatusBadge
              status={paymentSummary.status}
              className="h-7 self-center px-3 py-0"
            />
            <PaymentMethodBadge method={paymentSummary.method} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="ml-auto max-w-sm space-y-4">
          <div className="flex justify-between text-sm">
            <span className="font-medium text-muted-foreground">Subtotal</span>
            <span className="font-sans font-medium tabular-nums text-foreground">
              {formatGBP(order.subtotal)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium text-muted-foreground">Shipping Fee</span>
            <span className="font-sans font-medium tabular-nums text-foreground">
              + {formatGBP(order.shipping_fee)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium text-muted-foreground">Discount</span>
            <span className="font-sans font-medium tabular-nums text-foreground">
              - {formatGBP(order.discount_amount)}
            </span>
          </div>
          {showVat ? (
            <div className="flex justify-between text-sm">
              <span className="font-medium text-muted-foreground">{vatLabel}</span>
              <span className="font-sans font-medium tabular-nums text-foreground">
                {formatGBP(vatAmount)}
              </span>
            </div>
          ) : null}
          <div className="mt-4 flex items-center justify-between border-t pt-4">
            <span className="text-lg font-semibold uppercase">Total</span>
            <span className="font-sans text-2xl font-semibold tabular-nums text-foreground">
              {formatGBP(order.total_amount)}
            </span>
          </div>
          {paymentSummary.allocations.length ? (
            <div className="space-y-2 border-t pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Payment breakdown
              </p>
              {paymentSummary.allocations.map((allocation, index) => (
                <div
                  key={`${allocation.method}-${index}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-muted-foreground">
                    {getPaymentMethodLabel(allocation.method)}
                  </span>
                  <span className="font-sans font-medium tabular-nums text-foreground">
                    {formatGBP(allocation.amount)}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          {isStripePayablePayment ? (
            <div className="space-y-3 border-t pt-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Stripe payment link
                </p>
                <p className="text-xs text-muted-foreground">
                  {paymentLinkUrl
                    ? isPaymentLinkExpired
                      ? 'The current link has expired. Generate a new link before sending it.'
                      : 'Send this Stripe Checkout link to the customer so they can pay securely.'
                    : 'Generate a Stripe Checkout link for this pending payment.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {paymentLinkUrl && !isPaymentLinkExpired ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 gap-2 rounded-full text-xs font-semibold"
                      onClick={() => onCopyPaymentLink(paymentLinkUrl)}
                    >
                      <Copy className="h-4 w-4" />
                      Copy link
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="h-9 gap-2 rounded-full text-xs font-semibold"
                    >
                      <a href={paymentLinkUrl} target="_blank" rel="noreferrer">
                        <ExternalLink className="h-4 w-4" />
                        Open
                      </a>
                    </Button>
                  </>
                ) : null}
                <Button
                  type="button"
                  variant={paymentLinkUrl ? 'outline' : 'default'}
                  className="h-9 gap-2 rounded-full text-xs font-semibold"
                  onClick={onCreatePaymentLink}
                  disabled={
                    isCreatingPaymentLink || isUpdatingPayment || paymentLinkCooldown.isCoolingDown
                  }
                >
                  <RefreshCw className={`h-4 w-4 ${isCreatingPaymentLink ? 'animate-spin' : ''}`} />
                  {paymentLinkCooldown.isCoolingDown
                    ? `Regenerate in ${formatCountdown(paymentLinkCooldown.remainingMs)}`
                    : paymentLinkUrl
                      ? 'Regenerate link'
                      : 'Generate link'}
                </Button>
                {canConfirmStripePayment ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 gap-2 rounded-full border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                    onClick={onOpenConfirmPayment}
                    disabled={isUpdatingPayment || isCreatingPaymentLink}
                  >
                    <BanknoteIcon className="h-4 w-4" />
                    Mark paid
                  </Button>
                ) : null}
              </div>
              {paymentLinkExpiresAt ? (
                <p className="text-[11px] text-muted-foreground">
                  Expires at {paymentLinkExpiresAt.toLocaleString()}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </CardContent>
      <div className="border-t bg-surface-subtle px-6 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-semibold text-gray-800">
              {paymentSummary.status === 'PAID' ? 'Payment received' : 'Payment requires attention'}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {paymentSummary.isMixed
                ? 'Mixed payment breakdown is locked after order creation.'
                : 'Update payment after receiving cash, bank transfer, or manual confirmation.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            {canConfirmPayment ? (
              <Button
                className="h-9 shrink-0 gap-2 rounded-full bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
                onClick={onOpenConfirmPayment}
                disabled={isUpdatingPayment}
              >
                <BanknoteIcon className="h-4 w-4" />
                {paymentSummary.status === 'PARTIALLY_PAID' ? 'Mark as paid' : 'Receive payment'}
              </Button>
            ) : null}
            {canMarkPaymentPending ? (
              <ConfirmDialog
                title="Mark payment as pending?"
                description="This will move the latest payment back to Pending without changing fulfillment status."
                confirmText="Mark payment as pending"
                cancelText="Cancel"
                variant="default"
                onConfirm={() => onPaymentStatusChange('PENDING')}
                trigger={
                  <Button
                    variant="outline"
                    className="h-9 cursor-pointer rounded-full text-xs font-semibold"
                    disabled={isUpdatingPayment}
                  >
                    Mark payment as pending
                  </Button>
                }
              />
            ) : null}
            {canMarkPaymentFailed ? (
              <ConfirmDialog
                title="Mark payment as failed?"
                description="Use this when the latest manual payment attempt did not complete."
                confirmText="Mark failed"
                cancelText="Cancel"
                variant="destructive"
                onConfirm={() => onPaymentStatusChange('FAILED')}
                trigger={
                  <Button
                    variant="outline"
                    className="h-9 rounded-full border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 hover:text-rose-800"
                    disabled={isUpdatingPayment}
                  >
                    Mark failed
                  </Button>
                }
              />
            ) : null}
          </div>
        </div>
      </div>
    </Card>
  );
}
