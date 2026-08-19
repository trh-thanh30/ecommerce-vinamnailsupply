'use client';

import { getLatestPayment } from '@/app/features/orders/components/PaymentMeta';
import { useOrderDetail, useOrderRefunds } from '@/app/features/orders/hooks/useOrders';
import { summarizePayments } from '@repo/shared';
import {
  buildOrderActivities,
  canMoveOrderToShipping,
  canRefundOrder,
  getOrderReadiness,
  isPaymentReadyForShipping,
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
      canConfirmPayment: false,
      canMarkPaymentPending: false,
      canMarkPaymentFailed: false,
      activities: [],
    };
  }

  const customerEmail = order.customer?.user?.email || order.user?.email;
  const paymentSummary = summarizePayments(order.payments ?? [], order.total_amount);
  const vatAmount = Number(order.vat_amount ?? 0);
  const showVat = Boolean(order.vat_enabled) && vatAmount > 0;
  const vatLabel = order.vat_label?.trim() || 'VAT';
  const paymentReady = isPaymentReadyForShipping(paymentSummary);
  const readiness = getOrderReadiness({ order, paymentReady });
  const readinessIssues = [...readiness.blockingIssues, ...readiness.warningIssues];
  const canMoveToShipping = canMoveOrderToShipping({ order, paymentReady });
  const canRefund = canRefundOrder({ order, refunds, latestPayment });
  const createRefundHref = `/order-refunds/create?order_code=${encodeURIComponent(
    order.order_code,
  )}`;
  const canChangeFulfillment =
    order.refund_status !== 'REFUNDED' &&
    order.status !== 'CANCELLED' &&
    order.status !== 'DELIVERED';
  const canCancelOrder =
    !['CANCELLED', 'DELIVERED'].includes(order.status) && order.refund_status !== 'REFUNDED';
  const canConfirmPayment =
    !paymentSummary.isMixed &&
    latestPayment?.payment_method !== 'STRIPE' &&
    latestPayment?.status !== 'PAID' &&
    latestPayment?.status !== 'REFUNDED' &&
    latestPayment?.status !== 'PARTIALLY_REFUNDED';
  const canMarkPaymentPending =
    !paymentSummary.isMixed &&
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
    canConfirmPayment,
    canMarkPaymentPending,
    canMarkPaymentFailed,
    activities,
  };
}
