import { getPaymentMethodLabel } from '@/app/features/orders/components/PaymentMeta';
import { getRefundStatusLabel } from '@/app/features/orders/components/RefundBadges';
import {
  isInvoiceEmailQueuedForNumber,
  shouldPollInvoiceEmail,
  type Order,
  type OrderRefund,
  type Payment,
  type PaymentSummary,
} from '@repo/shared';
import { z } from 'zod';
import type { ActivityTone, OrderActivity } from './types';

const emailSchema = z.string().email();
const invoiceEmailMetadataSchema = z.object({
  status: z.enum(['QUEUED', 'SENT', 'FAILED', 'STALE']),
  trackingId: z.string().trim().min(1).optional(),
  lastQueuedAt: z.string().datetime({ offset: true }),
  lastSentAt: z.string().datetime({ offset: true }).optional(),
  lastFailedAt: z.string().datetime({ offset: true }).optional(),
  invoiceNumber: z.string().trim().min(1),
  lastQueuedBy: z.object({
    userId: z.string().trim().min(1),
    displayName: z.string().trim().min(1),
  }),
  recipient: emailSchema,
  revisionId: z.string().trim().min(1).optional(),
  staleAt: z.string().datetime({ offset: true }).optional(),
  staleReason: z.string().optional(),
});
const cancellationMetadataSchema = z.object({
  previousStatus: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPING']),
  cancelledAt: z.string().datetime({ offset: true }).optional(),
});
const invoiceCorrectionHistoryEntrySchema = z.object({
  id: z.string().trim().min(1),
  type: z.literal('INVOICE_CORRECTION'),
  actor: z.object({
    userId: z.string().trim().min(1),
    displayName: z.string().trim().min(1),
  }),
  reason: z.string(),
  createdAt: z.string().datetime({ offset: true }),
});

export function resolveInvoiceRecipientEmail(order: Pick<Order, 'email' | 'customer' | 'address'>) {
  const candidate =
    order.email?.trim() ||
    order.customer?.email?.trim() ||
    order.address?.email?.trim() ||
    undefined;

  return emailSchema.safeParse(candidate).success ? candidate : undefined;
}

export function getInvoiceEmailMetadata(order: Pick<Order, 'metadata'>) {
  const parsed = invoiceEmailMetadataSchema.safeParse(order.metadata?.invoiceEmail);
  return parsed.success ? parsed.data : undefined;
}

export function hasQueuedCurrentInvoiceEmail(order: Pick<Order, 'metadata' | 'invoice_number'>) {
  return isInvoiceEmailQueuedForNumber(getInvoiceEmailMetadata(order), order.invoice_number);
}

export function hasActiveCurrentInvoiceEmail(order: Pick<Order, 'metadata' | 'invoice_number'>) {
  const invoiceEmail = getInvoiceEmailMetadata(order);
  return (
    isInvoiceEmailQueuedForNumber(invoiceEmail, order.invoice_number) &&
    shouldPollInvoiceEmail(invoiceEmail)
  );
}

export function getCancellationRestoreStatus(order: Pick<Order, 'status' | 'metadata'>) {
  if (order.status !== 'CANCELLED') return undefined;

  const parsed = cancellationMetadataSchema.safeParse(order.metadata?.cancellation);
  return parsed.success ? parsed.data.previousStatus : undefined;
}

export function isPaymentReadyForShipping(paymentSummary: PaymentSummary) {
  return (
    paymentSummary.status === 'PAID' ||
    paymentSummary.status === 'PARTIALLY_REFUNDED' ||
    paymentSummary.method === 'CASH_ON_DELIVERY'
  );
}

export function getOrderReadinessIssues({
  order,
  paymentReady,
}: {
  order: Order;
  paymentReady: boolean;
}) {
  const readiness = getOrderReadiness({ order, paymentReady });
  return [...readiness.blockingIssues, ...readiness.warningIssues];
}

export function getOrderReadiness({
  order,
  paymentReady,
}: {
  order: Order;
  paymentReady: boolean;
}) {
  const hasOrderItems = Boolean(order.items?.length);
  const isPickup = order.fulfillment_method === 'PICKUP';
  const hasCustomerName = Boolean(order.receiver_name?.trim());
  const hasCustomerPhone = Boolean(order.receiver_phone?.trim());
  const hasShippingAddress = Boolean(order.shipping_address?.trim() && order.zip_code?.trim());

  const blockingIssues = [
    order.status !== 'PROCESSING' &&
      (isPickup
        ? 'Order must be prepared before pickup can be completed.'
        : 'Order must be in preparation before Shipping.'),
    order.refund_status === 'REFUNDED' && 'Fully refunded orders cannot be shipped.',
    !hasOrderItems && 'Order has no items.',
    !isPickup && !hasShippingAddress && 'Billing address or postcode is missing.',
    !paymentReady && 'Payment is not paid, partially refunded, or COD.',
  ].filter(Boolean) as string[];

  const warningIssues = [
    !isPickup && !hasCustomerName && 'Customer name is missing.',
    !isPickup && !hasCustomerPhone && 'Customer phone is missing.',
  ].filter(Boolean) as string[];

  return { blockingIssues, warningIssues };
}

export function canMoveOrderToShipping({
  order,
  paymentReady,
}: {
  order: Order;
  paymentReady: boolean;
}) {
  return getOrderReadiness({ order, paymentReady }).blockingIssues.length === 0;
}

export function canRefundOrder({
  order,
  refunds,
  paymentSummary,
}: {
  order: Order;
  refunds: OrderRefund[];
  paymentSummary: PaymentSummary;
}) {
  const hasFullRefund = refunds.some(
    (refund) => refund.refund_type === 'FULL' && refund.status !== 'FAILED',
  );

  return (
    ['CONFIRMED', 'PROCESSING', 'CANCELLED'].includes(order.status) &&
    paymentSummary.paidAmount > 0 &&
    order.refund_status !== 'REFUNDED' &&
    !hasFullRefund
  );
}

export function buildOrderActivities({
  order,
  latestPayment,
  refunds,
}: {
  order: Order;
  latestPayment?: Payment;
  refunds: OrderRefund[];
}): OrderActivity[] {
  const activities: OrderActivity[] = [
    {
      key: 'created',
      title: 'Order created',
      description:
        order.source === 'ADMIN'
          ? 'Created by admin and confirmation email queued.'
          : 'Created from customer checkout.',
      timestamp: order.created_at,
      tone: 'success',
    },
  ];

  if (order.confirmed_at) {
    activities.push({
      key: 'confirmed',
      title: 'Order confirmed',
      description: 'The order was confirmed and made ready for preparation.',
      timestamp: order.confirmed_at,
      tone: 'success',
    });
  }

  if (order.status === 'PROCESSING') {
    activities.push({
      key: 'processing',
      title: 'Order in preparation',
      description: 'Inventory deduction is handled when the order enters preparation.',
      timestamp: order.updated_at,
      tone: 'success',
    });
  }

  if (latestPayment?.paid_at) {
    activities.push({
      key: 'paid',
      title: 'Payment received',
      description: `${getPaymentMethodLabel(latestPayment.payment_method)} marked as paid.`,
      timestamp: latestPayment.paid_at,
      tone: 'success',
    });
  }

  if (order.shipped_at && order.fulfillment_method !== 'PICKUP') {
    activities.push({
      key: 'shipping',
      title: 'Order moved to shipping',
      description: 'The order has been handed to the shipping workflow.',
      timestamp: order.shipped_at,
      tone: 'success',
    });
  }

  if (order.delivered_at && order.fulfillment_method === 'PICKUP') {
    activities.push({
      key: 'picked_up',
      title: 'Order picked up',
      description: 'The customer collected this order in store.',
      timestamp: order.delivered_at,
      tone: 'success',
    });
  }

  if (order.delivered_at && order.fulfillment_method !== 'PICKUP') {
    activities.push({
      key: 'delivered',
      title: 'Order delivered',
      description: 'The order was marked as delivered.',
      timestamp: order.delivered_at,
      tone: 'success',
    });
  }

  if (order.status === 'CANCELLED') {
    activities.push({
      key: 'cancelled',
      title: 'Order cancelled',
      description: order.cancel_reason || 'The order was cancelled.',
      timestamp: order.updated_at,
      tone: 'danger',
    });
  }

  order.invoice_number_changes?.forEach((change) => {
    const actor = change.changed_by?.full_name || change.changed_by?.email || 'Admin';
    activities.push({
      key: `invoice-number-${change.id}`,
      title: 'Order/invoice number changed',
      description: `${actor} changed ${change.previous_number} to ${change.new_number}. Reason: ${change.reason}`,
      timestamp: change.created_at,
      tone: 'warning',
    });
  });

  if (Array.isArray(order.metadata?.editHistory)) {
    order.metadata.editHistory.forEach((candidate) => {
      const correction = invoiceCorrectionHistoryEntrySchema.safeParse(candidate);
      if (!correction.success) return;
      const entry = correction.data;
      activities.push({
        key: `invoice-correction-${entry.id}`,
        title: 'Invoice correction required',
        description: `${entry.actor.displayName} edited invoice information. Reason: ${entry.reason}`,
        timestamp: entry.createdAt,
        tone: 'warning',
      });
    });
  }

  const invoiceEmail = getInvoiceEmailMetadata(order);
  if (invoiceEmail) {
    const isQueueActive = shouldPollInvoiceEmail(invoiceEmail);
    const activityByStatus = {
      QUEUED: {
        title: isQueueActive
          ? 'Invoice email queued'
          : 'Invoice delivery status pending verification',
        description: `${invoiceEmail.lastQueuedBy.displayName} queued invoice ${invoiceEmail.invoiceNumber} for ${invoiceEmail.recipient}.`,
        timestamp: invoiceEmail.lastQueuedAt,
        tone: isQueueActive ? ('default' as const) : ('warning' as const),
      },
      SENT: {
        title: 'Invoice email sent',
        description: `${invoiceEmail.lastQueuedBy.displayName} sent invoice ${invoiceEmail.invoiceNumber} to ${invoiceEmail.recipient}.`,
        timestamp: invoiceEmail.lastSentAt || invoiceEmail.lastQueuedAt,
        tone: 'success' as const,
      },
      FAILED: {
        title: 'Invoice email failed',
        description: `Invoice ${invoiceEmail.invoiceNumber} could not be sent to ${invoiceEmail.recipient}.`,
        timestamp: invoiceEmail.lastFailedAt || invoiceEmail.lastQueuedAt,
        tone: 'danger' as const,
      },
      STALE: {
        title: 'Invoice requires resend',
        description: `Invoice ${invoiceEmail.invoiceNumber} became outdated after the order was edited.`,
        timestamp: invoiceEmail.staleAt || invoiceEmail.lastQueuedAt,
        tone: 'warning' as const,
      },
    }[invoiceEmail.status];

    activities.push({
      key: 'invoice-email-latest',
      ...activityByStatus,
    });
  }

  refunds.forEach((refund) => {
    activities.push({
      key: `refund-${refund.id}`,
      title: `${refund.refund_type === 'FULL' ? 'Full' : 'Partial'} refund — ${getRefundStatusLabel(refund.status)}`,
      description: refund.reason,
      timestamp: refund.updated_at || refund.created_at,
      tone: refund.status === 'FAILED' ? 'danger' : 'warning',
    });
  });

  return activities.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );
}

export function activityToneClass(tone: ActivityTone) {
  const toneClasses: Record<ActivityTone, string> = {
    success: 'bg-emerald-100 text-emerald-500',
    warning: 'bg-amber-100 text-amber-500',
    danger: 'bg-rose-100 text-rose-500',
    default: 'bg-slate-100 text-slate-500',
  };

  return toneClasses[tone];
}
