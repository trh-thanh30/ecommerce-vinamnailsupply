'use client';

import {
  useOrderDetail,
  useOrderRefunds,
  useSendOrderConfirmationEmail,
  useUpdateOrderPayment,
  useUpdateOrderStatus,
} from '@/app/features/orders/hooks/useOrders';
import { mapStockActionToDisplayText } from '@/app/views/orders/utils/mapping-stock-action';
import {
  formatDate,
  usePrintInvoice,
  useToast,
  type OrderItem,
  type OrderStatus,
  type PaymentStatus,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertCircle,
  ArrowLeft,
  BanknoteIcon,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  Package,
  Package2,
  Phone,
  Printer,
  RotateCcw,
  Truck,
  User,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ConfirmPaymentDialog } from '../../features/orders/components/ConfirmPaymentDialog';
import { OrderProgressStepper } from '../../features/orders/components/OrderProgressStepper';
import { OrderStatusBadge } from '../../features/orders/components/OrderStatusBadge';
import {
  getLatestPayment,
  getPaymentMethodLabel,
  PaymentStatusBadge,
} from '../../features/orders/components/PaymentMeta';

interface OrderDetailViewProps {
  order_code: string;
}

const NEXT_STATUS_ACTION: Partial<
  Record<OrderStatus, { status: OrderStatus; label: string; description: string }>
> = {
  PENDING: {
    status: 'CONFIRMED',
    label: 'Confirm order',
    description: 'This confirms the order and keeps it ready for preparation.',
  },
  CONFIRMED: {
    status: 'PROCESSING',
    label: 'Prepare order',
    description: 'Move this order into preparation.',
  },
  PROCESSING: {
    status: 'SHIPPING',
    label: 'Push to shipping',
    description: 'Move this order to Shipping after checking items and customer information.',
  },
  SHIPPING: {
    status: 'DELIVERED',
    label: 'Mark delivered',
    description: 'Mark this order as delivered.',
  },
};

export function OrderDetailView({ order_code }: OrderDetailViewProps) {
  const { data: order, isLoading } = useOrderDetail(order_code);
  const { data: refunds = [] } = useOrderRefunds(order_code);
  const { isPrintingInvoice, printInvoice } = usePrintInvoice();
  const updateStatus = useUpdateOrderStatus();
  const updatePayment = useUpdateOrderPayment();
  const sendConfirmationEmail = useSendOrderConfirmationEmail();
  const { success: toastSuccess, error: toastError } = useToast();
  const [confirmPaymentOpen, setConfirmPaymentOpen] = useState(false);
  const latestPayment = order ? getLatestPayment(order) : undefined;
  const customerEmail = order?.customer?.user?.email || order?.user?.email;
  const vatAmount = Number(order?.vat_amount ?? 0);
  const showVat = Boolean(order?.vat_enabled) && vatAmount > 0;
  const vatLabel = order?.vat_label?.trim() || 'VAT';

  const handlePrintInvoice = async () => {
    if (!order) return;

    await printInvoice({ orderCode: order.order_code, scope: 'admin' });
  };

  const handleStatusChange = async (newStatus: OrderStatus) => {
    try {
      await updateStatus.mutateAsync({ order_code, status: newStatus });
      toastSuccess('Order status updated successfully');
    } catch {
      toastError('Failed to update order status');
    }
  };

  const handlePaymentStatusChange = async (paymentStatus: PaymentStatus) => {
    try {
      await updatePayment.mutateAsync({
        order_code,
        payload: {
          payment_status: paymentStatus,
          payment_method: latestPayment?.payment_method || 'CASH_ON_DELIVERY',
          transaction_id: latestPayment?.transaction_id || null,
          paid_at: paymentStatus === 'PAID' ? new Date().toISOString() : null,
        },
      });
      toastSuccess('Payment status updated successfully');
    } catch {
      toastError('Failed to update payment status');
    }
  };

  const handleMarkAsShipping = async () => {
    try {
      await updateStatus.mutateAsync({ order_code, status: 'SHIPPING' });
      toastSuccess('Order moved to Shipping');
    } catch {
      toastError('Failed to move order to Shipping');
    }
  };

  const handleSendConfirmationEmail = async () => {
    try {
      await sendConfirmationEmail.mutateAsync(order_code);
      toastSuccess('Order confirmation email queued successfully');
    } catch {
      toastError('Failed to send order confirmation email');
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 pb-10 sm:space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive/50" />
        <p className="text-lg font-medium">Order not found.</p>
        <Link href="/orders">
          <Button variant="outline">Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const hasOrderItems = Boolean(order.items?.length);
  const hasCustomerInfo = Boolean(order.receiver_name && order.receiver_phone);
  const hasShippingAddress = Boolean(order.shipping_address && order.zip_code);
  const paymentReady =
    latestPayment?.status === 'PAID' ||
    latestPayment?.status === 'PARTIALLY_REFUNDED' ||
    latestPayment?.payment_method === 'CASH_ON_DELIVERY';
  const canMoveToShipping =
    ['CONFIRMED', 'PROCESSING'].includes(order.status) &&
    order.refund_status !== 'REFUNDED' &&
    hasOrderItems &&
    hasCustomerInfo &&
    hasShippingAddress &&
    paymentReady;
  const readinessIssues = [
    !['CONFIRMED', 'PROCESSING'].includes(order.status) &&
      'Order must be Confirmed or Processing before Shipping.',
    order.refund_status === 'REFUNDED' && 'Fully refunded orders cannot be shipped.',
    !hasOrderItems && 'Order has no items.',
    !hasCustomerInfo && 'Customer name or phone is missing.',
    !hasShippingAddress && 'Shipping address or ZIP code is missing.',
    !paymentReady && 'Payment is not paid, partially refunded, or COD.',
  ].filter(Boolean) as string[];
  const hasFullRefund = refunds.some(
    (refund) => refund.refund_type === 'FULL' && refund.status !== 'FAILED',
  );
  const canRefund =
    ['CONFIRMED', 'PROCESSING'].includes(order.status) &&
    (latestPayment?.status === 'PAID' || latestPayment?.status === 'PARTIALLY_REFUNDED') &&
    order.refund_status !== 'REFUNDED' &&
    !hasFullRefund;
  const createRefundHref = `/order-refunds/create?order_code=${encodeURIComponent(
    order.order_code,
  )}`;
  // Show confirm payment button for admin/COD orders with pending payment
  const nextStatusAction = NEXT_STATUS_ACTION[order.status];
  const canChangeFulfillment =
    order.refund_status !== 'REFUNDED' &&
    order.status !== 'CANCELLED' &&
    order.status !== 'DELIVERED';
  const canRunNextStatusAction =
    Boolean(nextStatusAction) &&
    canChangeFulfillment &&
    (nextStatusAction?.status !== 'SHIPPING' || canMoveToShipping);
  const canCancelOrder =
    !['CANCELLED', 'DELIVERED'].includes(order.status) && order.refund_status !== 'REFUNDED';
  const canConfirmPayment =
    latestPayment?.status !== 'PAID' &&
    latestPayment?.status !== 'REFUNDED' &&
    latestPayment?.status !== 'PARTIALLY_REFUNDED';
  const canMarkPaymentPending =
    latestPayment?.status === 'PAID' || latestPayment?.status === 'FAILED';
  const canMarkPaymentFailed = latestPayment?.status === 'PENDING' || !latestPayment;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3  sm:px-4 sm:space-y-8">
      <ConfirmPaymentDialog
        orderCode={order_code}
        open={confirmPaymentOpen}
        onOpenChange={setConfirmPaymentOpen}
      />
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
          <Link href="/orders">
            <Button
              variant="outline"
              size="icon"
              className="shrink-0 rounded-full shadow-sm hover:bg-primary/5"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="min-w-0">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              <h1 className="truncate text-2xl font-semibold uppercase tracking-tighter sm:text-3xl">
                Order #{order.order_code}
              </h1>
              <OrderStatusBadge status={order.status} className="h-6 px-3" />
              {order.refund_status && order.refund_status !== 'NONE' ? (
                <span className="h-6 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  {order.refund_status.replaceAll('_', ' ')}
                </span>
              ) : null}
            </div>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              Placed on {formatDate(order.created_at, { showTime: true })}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            variant="outline"
            size="lg"
            className="w-full rounded-full gap-2 font-semibold sm:w-auto"
            disabled={isPrintingInvoice}
            onClick={handlePrintInvoice}
          >
            {isPrintingInvoice ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Printer className="h-4 w-4" />
            )}
            Print Invoice
          </Button>
          {nextStatusAction ? (
            <ConfirmDialog
              title={`${nextStatusAction.label}?`}
              description={nextStatusAction.description}
              confirmText={nextStatusAction.label}
              cancelText="Cancel"
              variant="default"
              onConfirm={() => handleStatusChange(nextStatusAction.status)}
              trigger={
                <Button
                  size="lg"
                  className="w-full rounded-full gap-2 font-semibold sm:w-auto"
                  disabled={!canRunNextStatusAction || updateStatus.isPending}
                >
                  {updateStatus.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : nextStatusAction.status === 'SHIPPING' ? (
                    <Truck className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {nextStatusAction.label}
                </Button>
              }
            />
          ) : null}
          {canCancelOrder ? (
            <ConfirmDialog
              title="Cancel order?"
              description="This will cancel the order. Use this only when the order should no longer be fulfilled."
              confirmText="Cancel order"
              cancelText="Keep order"
              variant="destructive"
              onConfirm={() => handleStatusChange('CANCELLED')}
              trigger={
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full rounded-full font-semibold text-rose-700 hover:text-rose-800 sm:w-auto"
                  disabled={updateStatus.isPending}
                >
                  Cancel order
                </Button>
              }
            />
          ) : null}
        </div>
      </div>
      {/* Order Progress Stepper */}
      <OrderProgressStepper
        status={order.status}
        createdAt={String(order.created_at)}
        confirmedAt={order.confirmed_at ? String(order.confirmed_at) : null}
        shippedAt={order.shipped_at ? String(order.shipped_at) : null}
        deliveredAt={order.delivered_at ? String(order.delivered_at) : null}
        updatedAt={order.updated_at ? String(order.updated_at) : null}
      />
      {/* */}
      <div className="grid xl:grid-cols-[1fr_0.5fr] grid-cols-1 gap-5">
        {/* Main Content (Order Items & Summary) */}
        <div className="space-y-6 lg:space-y-8">
          {/* Order Items */}
          <Card className="border-none shadow-xl shadow-gray-200/50 overflow-hidden rounded-2xl">
            <CardHeader className="bg-gray-100 border-b py-4">
              <CardTitle className="text-xl font-semibold flex items-center gap-2 uppercase tracking-tight">
                <Package className="h-4 w-4 text-primary" />
                Order Items ({order.items?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="md:hidden">
                <div className="space-y-3 p-4">
                  {order.items?.map((item: OrderItem) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-border/70 bg-background p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white shadow-sm">
                          {item.image_url ? (
                            <Image
                              src={item.image_url}
                              alt={item.name}
                              fill
                              className="object-contain p-1"
                            />
                          ) : (
                            <Package className="h-6 w-6 text-muted-foreground/30" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-semibold">{item.name}</p>
                          {item.attributes && Object.entries(item.attributes).length > 0 && (
                            <p className="mt-1 text-[10px] font-bold uppercase text-muted-foreground">
                              {Object.entries(item.attributes)
                                .map(([k, v]) => `${k}: ${v}`)
                                .join(' | ')}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] font-semibold text-primary/70">
                            SKU: {item.sku || 'N/A'}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <div className="rounded-lg bg-muted/40 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                            Price
                          </p>
                          <p className="mt-1 text-xs font-bold">
                            ${Number(item.unit_price).toLocaleString()}
                          </p>
                        </div>
                        <div className="rounded-lg bg-muted/40 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                            Qty
                          </p>
                          <p className="mt-1 text-xs font-bold">x {item.quantity}</p>
                        </div>
                        <div className="rounded-lg bg-muted/40 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                            Total
                          </p>
                          <p className="mt-1 text-xs font-bold">
                            ${Number(item.total_price).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider">
                        {item.refund_status && item.refund_status !== 'NONE' ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">
                            {item.refund_status.replaceAll('_', ' ')}
                          </span>
                        ) : null}
                        {item.fulfillment_status ? (
                          <span className="rounded-full bg-zinc-100 px-2 py-1 text-zinc-700">
                            {item.fulfillment_status.replaceAll('_', ' ')}
                          </span>
                        ) : null}
                        {(item.refunded_qty ?? 0) > 0 ? (
                          <span className="rounded-full bg-rose-50 px-2 py-1 text-rose-700">
                            Refunded x{item.refunded_qty}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead className="bg-muted/10 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left font-semibold text-muted-foreground text-xs uppercase tracking-widest">
                        Product
                      </th>
                      <th className="px-6 py-3 text-right font-semibold text-muted-foreground text-xs uppercase tracking-widest">
                        Price
                      </th>
                      <th className="px-6 py-3 text-center font-semibold text-muted-foreground text-xs uppercase tracking-widest">
                        Qty
                      </th>
                      <th className="px-6 py-3 text-center font-semibold text-muted-foreground text-xs uppercase tracking-widest">
                        Fulfillment
                      </th>
                      <th className="px-6 py-3 text-right font-semibold text-muted-foreground text-xs uppercase tracking-widest">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {order.items?.map((item: OrderItem) => (
                      <tr key={item.id} className="hover:bg-muted/5 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <div className="h-14 w-14 rounded-xl border bg-white flex items-center justify-center shrink-0 relative overflow-hidden shadow-sm group-hover:shadow-md transition-shadow">
                              {item.image_url ? (
                                <Image
                                  src={item.image_url}
                                  alt={item.name}
                                  fill
                                  className="object-contain p-1"
                                />
                              ) : (
                                <Package className="h-6 w-6 text-muted-foreground/30" />
                              )}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-semibold text-xs text-gray-900 line-clamp-1">
                                {item.name}
                              </span>
                              {item.attributes && Object.entries(item.attributes).length > 0 && (
                                <span className="text-[10px] text-muted-foreground font-bold uppercase mt-0.5">
                                  {Object.entries(item.attributes)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(' | ')}
                                </span>
                              )}
                              <span className="text-xs text-primary/60 font-mono font-semibold mt-1">
                                SKU: {item.sku || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-gray-700 tracking-widest text-xs">
                          <span className="mr-1 text-xs opacity-70 font-medium font-mono">$</span>
                          {Number(item.unit_price).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-center text-nowrap">
                          <span className=" px-2 py-0.5 rounded-lg font-bold text-gray-700 text-xs">
                            × {item.quantity}
                          </span>
                          {(item.refunded_qty ?? 0) > 0 ? (
                            <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-rose-600">
                              Refunded x{item.refunded_qty}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex flex-col items-center gap-1">
                            {item.fulfillment_status ? (
                              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-700">
                                {item.fulfillment_status.replaceAll('_', ' ')}
                              </span>
                            ) : null}
                            {item.refund_status && item.refund_status !== 'NONE' ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                {item.refund_status.replaceAll('_', ' ')}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-gray-700 tracking-widest text-xs">
                          <span className="mr-1 text-xs opacity-70 font-medium font-mono">$</span>
                          {Number(item.total_price).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
            {/* Confirm Shipping Action */}
            {canMoveToShipping && (
              <div className="border-t bg-muted/20 px-6 py-4 flex items-center justify-end gap-3">
                {readinessIssues.length > 0 && (
                  <p className="text-xs text-muted-foreground mr-auto">{readinessIssues[0]}</p>
                )}
                <ConfirmDialog
                  title="Confirm shipment?"
                  description="The order will be moved to Shipping. Make sure all products have been packed."
                  confirmText="Confirm shipment"
                  cancelText="Cancel"
                  variant="default"
                  onConfirm={handleMarkAsShipping}
                  trigger={
                    <Button
                      className="h-9 rounded-full gap-2 font-semibold text-xs uppercase bg-primary text-white hover:bg-primary/90 cursor-pointer"
                      disabled={updateStatus.isPending}
                    >
                      {updateStatus.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Truck className="h-4 w-4" />
                      )}
                      Confirm shipment
                    </Button>
                  }
                />
              </div>
            )}
          </Card>

          {/* Payment */}
          <Card className="border-none shadow-xl shadow-gray-200/50 rounded-2xl">
            <CardHeader className="border-b py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-xl font-semibold flex items-center gap-2 uppercase tracking-tight">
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
              <div className="space-y-4 max-w-sm ml-auto">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Subtotal</span>
                  <span className="font-semibold tracking-widest text-sm">
                    <span className="mr-1 text-sm opacity-70 font-medium font-mono">$</span>
                    {Number(order.subtotal).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Shipping Fee</span>
                  <span className="text-sm  tracking-widest">
                    +<span className="mr-0.5 text-sm opacity-70 font-medium font-mono">$</span>
                    {Number(order.shipping_fee).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-red-500">
                  <span className="text-muted-foreground font-medium">Discount</span>
                  <span className="font-semibold text-sm  tracking-widest">
                    -<span className="mr-0.5 text-sm  opacity-70 font-medium font-mono">$</span>
                    {Number(order.discount_amount).toLocaleString()}
                  </span>
                </div>
                {showVat && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground font-medium">{vatLabel}</span>
                    <span className="font-semibold text-sm  tracking-widest">
                      +<span className="mr-0.5 text-sm opacity-70 font-medium font-mono">$</span>
                      {vatAmount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="pt-4 border-t flex justify-between items-center mt-4">
                  <span className="font-semibold text-lg uppercase tracking-wider">Total</span>
                  <span className="font-semibold text-2xl text-green-500 tracking-widest">
                    <span className="mr-1 text-xl opacity-70 font-medium font-sans">$</span>
                    {Number(order.total_amount).toLocaleString()}
                  </span>
                </div>
              </div>
            </CardContent>
            <div className="border-t bg-muted/20 px-6 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs font-semibold text-gray-800">
                    {latestPayment?.status === 'PAID'
                      ? 'Payment received'
                      : 'Payment requires attention'}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Update payment after receiving cash, bank transfer, or manual confirmation.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  {canConfirmPayment ? (
                    <Button
                      className="h-9 shrink-0 rounded-full gap-2 font-semibold text-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      onClick={() => setConfirmPaymentOpen(true)}
                      disabled={updatePayment.isPending}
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
                      onConfirm={() => handlePaymentStatusChange('PENDING')}
                      trigger={
                        <Button
                          variant="outline"
                          className="h-9 rounded-full font-semibold text-xs"
                          disabled={updatePayment.isPending}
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
                      onConfirm={() => handlePaymentStatusChange('FAILED')}
                      trigger={
                        <Button
                          variant="outline"
                          className="h-9 rounded-full border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 hover:text-rose-800"
                          disabled={updatePayment.isPending}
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

          <Card className="border-none shadow-xl shadow-gray-200/50 rounded-2xl">
            <CardHeader className="border-b py-4">
              <CardTitle className="text-xl font-semibold flex items-center gap-2 uppercase tracking-tight">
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
                      className="block py-4 first:pt-0 last:pb-0 transition-colors hover:bg-muted/20 sm:px-2"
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
                              {refund.status}
                            </span>
                          </div>
                          <p className="mt-3 text-sm font-semibold text-gray-800">
                            {refund.reason}
                          </p>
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
        </div>

        {/* Sidebar (Customer Info & Status) */}
        <div className="space-y-6 lg:space-y-8">
          {/* Customer Card */}
          <Card className="border-none shadow-xl shadow-gray-200/50 rounded-2xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl font-semibold flex items-center gap-2 uppercase tracking-tight">
                <User className="h-4 w-4 text-primary" />
                Customer Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center font-semibold text-xl text-primary uppercase">
                  {order.receiver_name.charAt(0)}
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm md:text-lg uppercase">
                    {order.receiver_name}
                  </span>
                  <span className="text-xs text-muted-foreground font-bold">REGULAR CUSTOMER</span>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-dashed">
                <div className="bg-white p-4 rounded-xl border">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                    Payment Overview
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <PaymentStatusBadge status={latestPayment?.status} />
                    <span className="text-xs font-medium text-gray-700">
                      {getPaymentMethodLabel(latestPayment?.payment_method)}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <span className="text-xs font-semibold text-gray-700">
                    {order.receiver_phone}
                  </span>
                </div>
                {customerEmail && (
                  <div className="flex items-start gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <span className="min-w-0 break-all text-xs font-semibold text-gray-700">
                      {customerEmail}
                    </span>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-700 leading-relaxed">
                      {order.shipping_address}
                    </span>
                    <span className="text-xs text-muted-foreground uppercase font-semibold tracking-widest">
                      Zip: {order.zip_code}
                    </span>
                  </div>
                </div>
                {order.note && (
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 mt-2">
                    <p className="text-xs font-semibold text-amber-800 uppercase flex items-center gap-1.5 mb-1.5">
                      <AlertCircle className="h-3 w-3" /> Note from Customer
                    </p>
                    <p className="text-xs font-medium text-amber-900 leading-relaxed italic">
                      &quot;{order.note}&quot;
                    </p>
                  </div>
                )}
              </div>
              <div className="flex items-start gap-3">
                <Package2 className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-700 leading-relaxed">
                    {mapStockActionToDisplayText(order.out_of_stock_action)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions / Misc */}
          <Card className="bg-white border-none shadow-xl rounded-2xl">
            <CardContent className="p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span className="font-semibold text-sm uppercase tracking-wider">
                  Ready to ship?
                </span>
              </div>
              <p className="text-xs text-gray-400 font-medium">
                Verify all items, customer details, and shipping address before moving this order to
                Shipping.
              </p>
              {readinessIssues.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-gray-300">
                  <p className="mb-2 font-semibold uppercase tracking-wider text-gray-600 font-semibold">
                    Checklist
                  </p>
                  <ul className="space-y-1">
                    {readinessIssues.map((issue) => (
                      <li key={issue} className="flex gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                        <span className="text-gray-600">{issue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-col gap-2 pt-2">
                <ConfirmDialog
                  title="Move order to Shipping?"
                  description="This will update the order status to Shipping. Confirm only after checking the items, customer information, and shipping address."
                  confirmText="Confirm Shipping"
                  cancelText="Cancel"
                  variant="default"
                  onConfirm={handleMarkAsShipping}
                  trigger={
                    <Button
                      className="w-full  text-white hover:cursor-pointer font-semibold text-xs uppercase h-10"
                      disabled={!canMoveToShipping || updateStatus.isPending}
                    >
                      <Truck className="mr-2 h-4 w-4" />
                      {updateStatus.isPending ? 'Updating...' : 'Mark as Shipping'}
                    </Button>
                  }
                />
                <Button
                  variant="outline"
                  className="w-full text-gray-900 hover:cursor-pointer font-semibold text-xs uppercase h-10 bg-gray-50"
                  onClick={handleSendConfirmationEmail}
                  disabled={sendConfirmationEmail.isPending}
                >
                  <Mail className="mr-2 h-4 w-4" />
                  {sendConfirmationEmail.isPending ? 'Sending...' : 'Send Confirmation Email'}
                </Button>
                {canRefund ? (
                  <Link href={createRefundHref} className="w-full">
                    <Button
                      variant="outline"
                      className="w-full border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 font-semibold text-xs uppercase h-10"
                    >
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Refund
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 font-semibold text-xs uppercase h-10"
                    disabled
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Refund
                  </Button>
                )}
                {!canRefund && (
                  <p className="pt-1 text-[11px] font-medium leading-relaxed text-gray-400">
                    Refund is available only for paid Confirmed or Processing orders.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
