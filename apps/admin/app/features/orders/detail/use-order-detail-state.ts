'use client';

import { getLatestPayment } from '@/app/features/orders/components/PaymentMeta';
import { useOrderDetail, useOrderRefunds } from '@/app/features/orders/hooks/useOrders';
import { canPermanentlyDeleteOrder } from '@/app/features/orders/utils/delete-order';
import { summarizePayments } from '@repo/shared';
import {
  buildOrderActivities,
  canMoveOrderToShipping,
  canRefundOrder,
  getCancellationRestoreStatus,
  getOrderReadiness,
  hasActiveCurrentInvoiceEmail,
  hasQueuedCurrentInvoiceEmail,
  isPaymentReadyForShipping,
  resolveInvoiceRecipientEmail,
} from './utils';

export function useOrderDetailState(orderCode: string) {
  const { data: order, isLoading } = useOrderDetail(orderCode);
  const { data: refunds = [] } = useOrderRefunds(orderCode);
  const latestPayment = order ? getLatestPayment(order) : undefined;

  if (!order) {
    return {
      order,
      refunds,
      latestPayment,
      paymentSummary: summarizePayments([], 0),
      isLoading,
      customerEmail: undefined,
      invoiceRecipientEmail: undefined,
      invoiceEmailBlockedReason: 'Invoice has not been issued for this order.',
      hasQueuedInvoiceEmail: false,
      vatAmount: 0,
      showVat: false,
      vatLabel: 'VAT',
      paymentReady: false,
      canMoveToShipping: false,
      readinessIssues: [],
      blockingReadinessIssues: [],
      overrideReadinessIssues: [],
      canRefund: false,
      createRefundHref: '',
      canChangeFulfillment: false,
      canRunNextStatusAction: false,
      nextStatusActionIssues: [],
      canCancelOrder: false,
      canDeletePermanently: false,
      cancellationRestoreStatus: undefined,
      cancellationRestoreBlockedReason: undefined,
      canConfirmPayment: false,
      canConfirmStripePayment: false,
      canMarkPaymentPending: false,
      canMarkPaymentFailed: false,
      activities: [],
    };
  }

  const customerEmail = order.customer?.user?.email || order.user?.email;
  const invoiceRecipientEmail = resolveInvoiceRecipientEmail(order);
  const hasActiveInvoiceEmail = hasActiveCurrentInvoiceEmail(order);
  const invoiceEmailBlockedReason = !order.invoice_number?.trim()
    ? 'Issue an Invoice Number before sending the invoice.'
    : !invoiceRecipientEmail
      ? 'Add a valid customer email before sending the invoice.'
      : hasActiveInvoiceEmail
        ? 'Invoice email is already queued.'
        : undefined;
  const hasQueuedInvoiceEmail = hasQueuedCurrentInvoiceEmail(order);
  const paymentSummary = summarizePayments(order.payments ?? [], order.total_amount);
  const vatAmount = Number(order.vat_amount ?? 0);
  const showVat = Boolean(order.vat_enabled) && vatAmount > 0;
  const vatLabel = order.vat_label?.trim() || 'VAT';
  const paymentReady = isPaymentReadyForShipping(paymentSummary);
  const readiness = getOrderReadiness({ order, paymentReady });
  const readinessIssues = [...readiness.blockingIssues, ...readiness.warningIssues];
  const canMoveToShipping = canMoveOrderToShipping({ order, paymentReady });
  const canRefund = canRefundOrder({ order, refunds, paymentSummary });
  const createRefundHref = `/order-refunds/create?order_code=${encodeURIComponent(
    order.order_code,
  )}`;
  const canChangeFulfillment =
    order.refund_status !== 'REFUNDED' &&
    order.status !== 'CANCELLED' &&
    order.status !== 'DELIVERED';
  const canCancelOrder =
    !['CANCELLED', 'DELIVERED'].includes(order.status) && order.refund_status !== 'REFUNDED';
  const canDeletePermanently = canPermanentlyDeleteOrder(order.status, paymentSummary.status);
  const cancellationRestoreStatus =
    order.refund_status !== 'REFUNDED' ? getCancellationRestoreStatus(order) : undefined;
  const cancellationRestoreBlockedReason =
    order.status === 'CANCELLED' && order.refund_status !== 'REFUNDED' && !cancellationRestoreStatus
      ? 'Previous order status is unavailable for this legacy cancellation.'
      : undefined;
  const canConfirmPayment =
    !paymentSummary.isMixed &&
    latestPayment?.payment_method !== 'STRIPE' &&
    paymentSummary.status !== 'PAID' &&
    paymentSummary.status !== 'REFUNDED' &&
    paymentSummary.status !== 'PARTIALLY_REFUNDED';
  const canConfirmStripePayment =
    !paymentSummary.isMixed &&
    latestPayment?.payment_method === 'STRIPE' &&
    (latestPayment.status === 'PENDING' || latestPayment.status === 'FAILED') &&
    paymentSummary.status !== 'PAID' &&
    paymentSummary.status !== 'REFUNDED' &&
    paymentSummary.status !== 'PARTIALLY_REFUNDED';
  const canMarkPaymentPending =
    !paymentSummary.isMixed &&
    paymentSummary.status !== 'PARTIALLY_PAID' &&
    (latestPayment?.status === 'PAID' || latestPayment?.status === 'FAILED');
  const canMarkPaymentFailed =
    !paymentSummary.isMixed && (latestPayment?.status === 'PENDING' || !latestPayment);
  const activities = buildOrderActivities({ order, latestPayment, refunds });

  return {
    order,
    refunds,
    latestPayment,
    paymentSummary,
    isLoading,
    customerEmail,
    invoiceRecipientEmail,
    invoiceEmailBlockedReason,
    hasQueuedInvoiceEmail,
    vatAmount,
    showVat,
    vatLabel,
    paymentReady,
    canMoveToShipping,
    readinessIssues,
    blockingReadinessIssues: readiness.blockingIssues,
    overrideReadinessIssues: readiness.warningIssues,
    canRefund,
    createRefundHref,
    canChangeFulfillment,
    canCancelOrder,
    canDeletePermanently,
    cancellationRestoreStatus,
    cancellationRestoreBlockedReason,
    canConfirmPayment,
    canConfirmStripePayment,
    canMarkPaymentPending,
    canMarkPaymentFailed,
    activities,
  };
}
