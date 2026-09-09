'use client';

import { reviewApi } from '@/app/api/review.api';
import {
  canRetryPayment,
  getLatestPayment,
  getPaymentMethodLabel,
  PaymentStatusBadge,
} from '@/app/components/orders/paymentMeta';
import FallbackImage from '@/app/components/ui/FallbackImage';
import { useOrderByCode } from '@/app/hooks/useOrders';
import { getStatusConfig } from '@/app/views/profile/utils/get-status-order';
import { cn, formatPrice } from '@/lib/utils';
import {
  getVatLabel,
  formatDate,
  isInvoiceIssued,
  OrderItem,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  usePrintInvoice,
  type CanReviewResponse,
} from '@repo/shared';
import { useQueries } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  MessageSquarePlus,
  Package,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useMemo } from 'react';

interface OrderDetailViewProps {
  orderCode: string;
  backHref?: string;
  onReview?: (item: OrderItem, eligibility?: CanReviewResponse) => void;
}

export function OrderDetailView({
  orderCode,
  backHref = '/profile/orders',
  onReview,
}: OrderDetailViewProps) {
  const router = useRouter();
  const { data: order, isLoading } = useOrderByCode(orderCode);
  const { isPrintingInvoice, printInvoice } = usePrintInvoice();
  const latestPayment = order ? getLatestPayment(order) : undefined;
  const shippingEmail = order?.email || order?.customer?.user?.email || order?.user?.email;
  const refunds = order?.refunds ?? [];
  const completedRefunds = refunds.filter((refund) => refund.status === 'COMPLETED');
  const refundTotal = completedRefunds.reduce(
    (sum, refund) => sum + Number(refund.refund_amount),
    0,
  );
  const hasFullRefund = completedRefunds.some((refund) => refund.refund_type === 'FULL');
  const hasPartialRefund = completedRefunds.some((refund) => refund.refund_type === 'PARTIAL');
  const reviewableProducts = useMemo(
    () =>
      order?.status === 'DELIVERED' ? (order.items || []).filter((item) => !!item.product_id) : [],
    [order],
  );
  const reviewQueries = useQueries({
    queries: reviewableProducts.map((item) => ({
      queryKey: ['can-review', item.id],
      queryFn: () => reviewApi.checkCanReview(item.id),
      enabled: !!order && order.status === 'DELIVERED',
      staleTime: 60_000,
    })),
  });

  const getReviewState = (itemId: string) => {
    const itemIndex = reviewableProducts.findIndex((item) => item.id === itemId);
    const query = itemIndex >= 0 ? reviewQueries[itemIndex] : undefined;

    if (!query || query.isLoading || query.isPending) {
      return 'checking' as const;
    }

    if (query.data?.canReview) {
      return 'eligible' as const;
    }

    return 'reviewed' as const;
  };
  const getReviewEligibility = (itemId: string) => {
    const itemIndex = reviewableProducts.findIndex((item) => item.id === itemId);
    return itemIndex >= 0 ? reviewQueries[itemIndex]?.data : undefined;
  };
  const pendingReviewProducts = reviewableProducts.filter(
    (item) => getReviewState(item.id) !== 'reviewed',
  );
  const vatAmount = Number(order?.vat_amount ?? 0);
  const showVat = Boolean(order?.vat_enabled) && vatAmount > 0;
  const vatLabel = getVatLabel({ vat_label: order?.vat_label });
  const canPrintInvoice = Boolean(order && isInvoiceIssued(order) && order.can_download_invoice);
  const handlePrintInvoice = async (format: 'A4' | 'THERMAL_80' = 'A4') => {
    if (!order || !canPrintInvoice) return;

    await printInvoice({
      orderCode: order.order_code,
      invoiceNumber: order.invoice_number,
      scope: 'customer',
      format,
    });
  };

  return (
    <div className="min-w-0 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700 ">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 rounded-lg border border-zinc-100 bg-white px-3 py-2 text-xs font-medium uppercase tracking-wider text-primary-400 shadow-sm transition-all hover:border-primary-100 hover:bg-primary-50 hover:text-primary-500"
      >
        <ArrowLeft size={16} />
        Back
      </Link>

      <div className="overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-sm">
        <div className="sticky top-0 z-10 border-b border-zinc-100 bg-white p-4 sm:p-6">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-400 shrink-0">
                <Package size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-lg font-medium text-primary-400 sm:text-xl">
                  Order {order ? resolveOrderDisplayNumber(order) : 'Details'}
                </h1>
                {order && (
                  <>
                    <p className="text-[10px] sm:text-xs text-zinc-400 font-medium truncate">
                      Placed on {formatDate(order.created_at, { showTime: true })}
                    </p>
                    <p className="truncate text-[10px] font-medium text-zinc-400 sm:text-xs">
                      Invoice: {resolveInvoiceNumber(order.invoice_number)}
                    </p>
                  </>
                )}
              </div>
            </div>
            {canPrintInvoice ? (
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <button
                  type="button"
                  disabled={isPrintingInvoice}
                  onClick={() => handlePrintInvoice()}
                  className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary-100 bg-primary-50 px-4 text-[10px] font-medium uppercase tracking-widest text-primary-500 transition-colors hover:border-primary-200 hover:bg-primary-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  {isPrintingInvoice ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Printer size={14} />
                  )}
                  {isPrintingInvoice ? 'Preparing Invoice...' : 'Print Invoice'}
                </button>
                <button
                  type="button"
                  disabled={isPrintingInvoice}
                  onClick={() => handlePrintInvoice('THERMAL_80')}
                  className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-[10px] font-medium uppercase tracking-widest text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  <Printer size={14} />
                  Thermal 80mm
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-4">
            <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
            <p className="text-zinc-500 text-sm font-medium animate-pulse">
              Fetching order details...
            </p>
          </div>
        ) : order ? (
          <div className="p-2 sm:p-6 space-y-4 sm:space-y-6 flex-1 min-w-0 w-full overflow-x-hidden overflow-y-auto">
            {/* Status Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div
                className={cn(
                  'p-4 rounded-2xl border border-zinc-100 bg-white  flex items-center gap-4 transition-all duration-500',
                  getStatusConfig(order.status).borderColor,
                )}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center',
                    getStatusConfig(order.status).color,
                    getStatusConfig(order.status).bgColor,
                  )}
                >
                  {React.createElement(getStatusConfig(order.status).icon, { size: 20 })}
                </div>
                <div>
                  <div
                    className={`text-xs uppercase font-medium tracking-widest ${getStatusConfig(order.status).color} mb-0.5`}
                  >
                    Order Status
                  </div>
                  <div className={`text-sm font-medium ${getStatusConfig(order.status).color}`}>
                    {getStatusConfig(order.status).label}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-zinc-100 bg-white flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-400">
                  <CreditCard size={20} />
                </div>
                <div>
                  <div className="text-xs uppercase font-medium tracking-widest text-primary-400 mb-1">
                    Payment
                  </div>
                  <div className="flex items-center gap-2">
                    <PaymentStatusBadge status={latestPayment?.status} />
                    <span className="text-xs font-medium text-zinc-900">
                      {getPaymentMethodLabel(latestPayment?.payment_method)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-zinc-100 bg-white flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-400">
                  <Calendar size={20} />
                </div>
                <div>
                  <div className="text-xs uppercase font-medium tracking-widest text-primary-400 mb-0.5">
                    Delivery Estimate
                  </div>
                  <div className="text-sm font-medium text-zinc-900">3-5 Business Days</div>
                </div>
              </div>
            </div>

            {(hasFullRefund || hasPartialRefund) && (
              <div className="rounded-2xl border border-red-100 bg-red-50/70 p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-red-500">
                    <RotateCcw size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium uppercase tracking-widest text-red-500">
                      {hasFullRefund ? 'Refunded' : 'Partial Refund'}
                    </div>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-red-500">
                      {hasFullRefund
                        ? `This order was refunded due to out of stock items. Refund amount: £${formatPrice(refundTotal)}.`
                        : `Some out of stock items were refunded. Refund amount: £${formatPrice(refundTotal)}. The remaining items will continue to dispatch.`}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Items */}
            <div className="bg-white rounded-2xl border border-zinc-100 overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-50 bg-zinc-50/30">
                <h3 className="text-xs font-medium uppercase tracking-widest text-primary-400 flex items-center gap-2">
                  <Package size={14} /> Order Items ({order.items?.length || 0})
                </h3>
              </div>
              <div className="divide-y divide-zinc-50">
                {order.items?.map((item, idx) => (
                  <div
                    key={idx}
                    className="group grid grid-cols-[4rem_minmax(0,1fr)] gap-3 p-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:p-4"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-zinc-100 bg-zinc-50">
                      <FallbackImage
                        src={item.image_url}
                        alt={item.name}
                        fill
                        fallbackVariant="thumbnail"
                        className="object-cover p-1 group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="min-w-0">
                        {item.product?.slug ? (
                          <Link
                            href={`/product/${item.product.slug}`}
                            className="line-clamp-2 text-sm font-medium leading-snug text-zinc-900 transition-colors hover:text-primary-400 sm:truncate"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <div className="line-clamp-2 text-sm font-medium leading-snug text-zinc-900 sm:truncate">
                            {item.name}
                          </div>
                        )}
                      </div>
                      <div className="text-[11px] font-medium text-zinc-400">
                        SKU: {item.sku || 'N/A'} • Qty: {item.quantity}
                      </div>
                      {(item.refund_status === 'REFUNDED' ||
                        (order.status === 'DELIVERED' &&
                          getReviewState(item.id) === 'eligible')) && (
                        <div className="flex flex-wrap items-center gap-2">
                          {item.refund_status === 'REFUNDED' && (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-emerald-700">
                              Refunded
                            </span>
                          )}
                          {order.status === 'DELIVERED' &&
                            getReviewState(item.id) === 'eligible' && (
                              <button
                                onClick={() => onReview?.(item, getReviewEligibility(item.id))}
                                className="rounded-full bg-primary-50 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-primary-400 transition-colors hover:bg-primary-400 hover:text-white cursor-pointer"
                              >
                                {getReviewEligibility(item.id)?.mode === 'edit'
                                  ? 'Edit Review'
                                  : 'Review'}
                              </button>
                            )}
                        </div>
                      )}
                    </div>
                    <div className="col-start-2 flex items-baseline justify-between gap-3 text-right sm:col-start-auto sm:block">
                      <span className="text-xs font-medium text-zinc-400 sm:hidden">
                        Item total
                      </span>
                      <div>
                        <div className="text-sm font-medium text-zinc-900">
                          £{formatPrice(Number(item.total_price))}
                        </div>
                        <div className="text-xs text-zinc-500 font-medium">
                          £{formatPrice(Number(item.unit_price))} ea
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Retry Payment CTA for PENDING orders */}
            {canRetryPayment(order) && (
              <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <RefreshCw size={16} className="text-amber-600" />
                  <h3 className="text-xs font-medium uppercase tracking-widest text-amber-700">
                    Payment Required
                  </h3>
                </div>
                <p className="text-xs text-amber-800 font-medium leading-relaxed">
                  This order is awaiting payment. Complete your payment to proceed with processing.
                </p>
                <button
                  onClick={() => {
                    router.push(`/retry-payment/${order.id}`);
                  }}
                  className="group relative flex w-full cursor-pointer items-center justify-between overflow-hidden rounded-xl bg-primary-400 px-5 py-3.5 text-center text-[10px] font-medium uppercase tracking-widest text-white shadow-md shadow-primary-400/20 transition-all duration-500 ease-out hover:bg-primary-500 hover:shadow-primary-500/30 active:scale-[0.98] sm:px-6 sm:py-4 sm:text-xs"
                >
                  <span className="relative z-10 flex items-center gap-2 transition-transform duration-500 group-hover:translate-x-1">
                    <RefreshCw
                      size={14}
                      className="shrink-0 transition-transform duration-700 group-hover:rotate-180"
                    />
                    Complete Payment
                  </span>
                  <div className="hidden h-px w-8 bg-white/20 transition-all duration-500 group-hover:w-12 sm:block sm:w-12 sm:group-hover:w-16" />
                  <span className="relative z-10 text-sm font-medium transition-transform duration-500 group-hover:scale-110 sm:text-base">
                    £{formatPrice(Number(order.total_amount))}
                  </span>
                </button>
              </div>
            )}

            {order.status !== 'DELIVERED' && order.status !== 'PENDING' && (
              <div className="bg-amber-50/70 rounded-2xl border border-amber-100 md:p-5 p-3">
                <h3 className="text-[10px] font-medium uppercase tracking-widest text-amber-700 mb-2">
                  Review Availability
                </h3>
                <p className="text-xs text-amber-800 font-medium leading-relaxed">
                  Reviews are available after the order is marked as <strong>Delivered</strong>.
                  Current status: <strong>{getStatusConfig(order.status).label}</strong>.
                </p>
              </div>
            )}

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Shipping Address */}
              <div className="bg-white rounded-2xl border border-zinc-100 p-5 space-y-4">
                <h3 className="text-xs font-medium uppercase tracking-widest text-primary-400 flex items-center gap-2 mb-4">
                  <MapPin size={14} /> Shipping Information
                </h3>
                <div className="space-y-3">
                  <div className="flex min-w-0 items-center gap-2.5 text-xs font-medium text-zinc-500">
                    <User size={14} className="shrink-0 text-primary-300" />
                    <h4 className="text-sm font-medium text-zinc-900">{order.receiver_name}</h4>
                  </div>

                  {shippingEmail && (
                    <div className="flex min-w-0 items-center gap-2.5 text-xs font-medium text-zinc-500">
                      <Mail size={14} className="shrink-0 text-primary-300" />
                      <span className="truncate">{shippingEmail}</span>
                    </div>
                  )}
                  <div className="flex min-w-0  gap-2.5 items-center">
                    <MapPin size={14} className="shrink-0 text-primary-300" />
                    <div className="text-xs text-zinc-500 leading-relaxed font-medium">
                      {order.shipping_address}, {order.zip_code}
                    </div>
                  </div>
                  <div className="flex min-w-0  gap-2.5 items-center">
                    <Phone size={12} className="shrink-0 text-primary-300" />
                    <div className="text-xs text-zinc-500 leading-relaxed font-medium">
                      {order.receiver_phone}
                    </div>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div className="bg-white rounded-2xl border border-zinc-100 p-5 space-y-4">
                <h3 className="text-xs font-medium uppercase tracking-widest text-primary-400 flex items-center gap-2 mb-4">
                  <CreditCard size={14} /> Order Summary
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs font-medium text-zinc-500">
                    <span>Payment Status</span>
                    <PaymentStatusBadge status={latestPayment?.status} />
                  </div>
                  <div className="flex justify-between items-center text-xs font-medium text-zinc-500">
                    <span>Payment Method</span>
                    <span>{getPaymentMethodLabel(latestPayment?.payment_method)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-medium text-zinc-500">
                    <span>Subtotal</span>
                    <span>£{formatPrice(Number(order.subtotal))}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-medium text-zinc-500">
                    <span>Shipping</span>
                    <span>£{formatPrice(Number(order.shipping_fee))}</span>
                  </div>
                  {Number(order.discount_amount) > 0 && (
                    <div className="flex justify-between items-center text-xs font-medium text-green-600">
                      <span>Discount</span>
                      <span>-£{formatPrice(Number(order.discount_amount))}</span>
                    </div>
                  )}
                  {refundTotal > 0 && (
                    <div className="flex justify-between items-center text-xs font-medium text-emerald-600">
                      <span>Refunded</span>
                      <span>-£{formatPrice(refundTotal)}</span>
                    </div>
                  )}
                  {showVat && (
                    <div className="flex justify-between items-center text-xs font-medium text-zinc-500">
                      <span>{vatLabel}</span>
                      <span>£{formatPrice(vatAmount)}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-zinc-50 flex justify-between items-center">
                    <span className="text-sm font-medium text-primary-400 uppercase">
                      Total Amount
                    </span>
                    <span className="text-lg font-medium text-primary-400">
                      £{formatPrice(Number(order.total_amount))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {order.status === 'DELIVERED' && pendingReviewProducts.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-primary-100/60 bg-white">
                <div className="border-b border-primary-50 bg-primary-50/30 px-4 py-3 sm:px-5 sm:py-4">
                  <h3 className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-primary-400 sm:text-xs sm:tracking-widest">
                    <MessageSquarePlus size={14} /> Review Your Purchase
                  </h3>
                </div>
                <div className="space-y-3 p-3 sm:p-4">
                  {pendingReviewProducts.map((item) => {
                    const reviewState = getReviewState(item.id);

                    return (
                      <div
                        key={item.id}
                        className="flex min-w-0 items-center gap-3 rounded-xl border border-zinc-100 bg-white p-3 transition-colors hover:border-primary-100"
                      >
                        <div className="contents">
                          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-zinc-100 bg-zinc-50">
                            <FallbackImage
                              src={item.image_url}
                              alt={item.name}
                              fill
                              fallbackVariant="thumbnail"
                              className="object-cover p-1"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-zinc-900">
                              {item.name}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] font-medium text-zinc-400">
                              Qty: {item.quantity} • SKU: {item.sku || 'N/A'}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          {reviewState === 'checking' && (
                            <span className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                              <Loader2 size={14} className="animate-spin" />
                              Checking
                            </span>
                          )}
                          {reviewState === 'eligible' && (
                            <button
                              onClick={() => onReview?.(item, getReviewEligibility(item.id))}
                              className="inline-flex h-8 items-center justify-center rounded-full bg-primary-400 px-4 text-[10px] font-medium uppercase tracking-wider text-white transition-colors hover:bg-primary-500 cursor-pointer"
                            >
                              {getReviewEligibility(item.id)?.mode === 'edit'
                                ? 'Edit Review'
                                : 'Write Review'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {order.note && (
              <div className="bg-primary-50/30 rounded-2xl border border-primary-50/50 p-5">
                <h3 className="text-[10px] font-medium uppercase tracking-widest text-primary-400 mb-2">
                  Order Note
                </h3>
                <p className="text-xs text-zinc-600 font-medium italic leading-relaxed">
                  &quot;{order.note}&quot;
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="py-20 text-center">
            <p className="text-zinc-500">Failed to load order details.</p>
          </div>
        )}
      </div>
    </div>
  );
}
