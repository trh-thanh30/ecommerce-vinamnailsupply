import {
  getPaymentMethodLabel,
  PaymentStatusBadge,
} from '@/app/features/orders/components/PaymentMeta';
import type { Order, Payment, PaymentStatus } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { BanknoteIcon, CreditCard } from 'lucide-react';

export function OrderPaymentCard({
  order,
  latestPayment,
  vatAmount,
  showVat,
  vatLabel,
  canConfirmPayment,
  canMarkPaymentPending,
  canMarkPaymentFailed,
  isUpdatingPayment,
  onOpenConfirmPayment,
  onPaymentStatusChange,
}: {
  order: Order;
  latestPayment?: Payment;
  vatAmount: number;
  showVat: boolean;
  vatLabel: string;
  canConfirmPayment: boolean;
  canMarkPaymentPending: boolean;
  canMarkPaymentFailed: boolean;
  isUpdatingPayment: boolean;
  onOpenConfirmPayment: () => void;
  onPaymentStatusChange: (paymentStatus: PaymentStatus) => void;
}) {
  return (
    <Card className="rounded-2xl border-none shadow-xl shadow-gray-200/50">
      <CardHeader className="border-b py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
            <CreditCard className="h-4 w-4 text-primary" />
            Payment
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <PaymentStatusBadge status={latestPayment?.status} />
            <span className="rounded-full border bg-muted/40 px-3 py-1 text-xs font-semibold">
              {getPaymentMethodLabel(latestPayment?.payment_method)}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="ml-auto max-w-sm space-y-4">
          <div className="flex justify-between text-sm">
            <span className="font-medium text-muted-foreground">Subtotal</span>
            <span className="text-sm font-semibold tracking-widest">
              <span className="mr-1 font-mono text-sm font-medium opacity-70">$</span>
              {Number(order.subtotal).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="font-medium text-muted-foreground">Shipping Fee</span>
            <span className="text-sm tracking-widest">
              +<span className="mr-0.5 font-mono text-sm font-medium opacity-70">$</span>
              {Number(order.shipping_fee).toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-sm text-red-500">
            <span className="font-medium text-muted-foreground">Discount</span>
            <span className="text-sm font-semibold tracking-widest">
              -<span className="mr-0.5 font-mono text-sm font-medium opacity-70">$</span>
              {Number(order.discount_amount).toLocaleString()}
            </span>
          </div>
          {showVat ? (
            <div className="flex justify-between text-sm">
              <span className="font-medium text-muted-foreground">{vatLabel}</span>
              <span className="text-sm font-semibold tracking-widest">
                +<span className="mr-0.5 font-mono text-sm font-medium opacity-70">$</span>
                {vatAmount.toLocaleString()}
              </span>
            </div>
          ) : null}
          <div className="mt-4 flex items-center justify-between border-t pt-4">
            <span className="text-lg font-semibold uppercase tracking-wider">Total</span>
            <span className="text-2xl font-semibold tracking-widest text-green-500">
              <span className="mr-1 font-sans text-xl font-medium opacity-70">$</span>
              {Number(order.total_amount).toLocaleString()}
            </span>
          </div>
        </div>
      </CardContent>
      <div className="border-t bg-muted/20 px-6 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-semibold text-gray-800">
              {latestPayment?.status === 'PAID' ? 'Payment received' : 'Payment requires attention'}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Update payment after receiving cash, bank transfer, or manual confirmation.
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
                Receive payment
              </Button>
            ) : null}
            {canMarkPaymentPending ? (
              <ConfirmDialog
                title="Mark payment as pending?"
                description="This will move the latest payment back to Pending without changing fulfillment status."
                confirmText="Mark pending"
                cancelText="Cancel"
                variant="default"
                onConfirm={() => onPaymentStatusChange('PENDING')}
                trigger={
                  <Button
                    variant="outline"
                    className="h-9 cursor-pointer rounded-full text-xs font-semibold"
                    disabled={isUpdatingPayment}
                  >
                    Mark pending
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
