import { getPaymentMethodLabel } from '@/app/features/orders/components/PaymentMeta';
import { getRefundStatusLabel } from '@/app/features/orders/components/RefundBadges';
import {
  formatDate,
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
const orderEditHistoryEntrySchema = z.object({
  id: z.string().trim().min(1),
  type: z.enum([
    'ORDER_ITEMS',
    'CUSTOMER_INFO',
    'SHIPPING_ADDRESS',
    'PRICING',
    'ORDER_NOTE',
    'INVENTORY_RECONCILIATION',
    'PAYMENT_RECONCILIATION',
    'PAYMENT_METHOD',
    'ORDER_DATE',
    'INVOICE_CORRECTION',
  ]),
  actor: z.object({
    userId: z.string().trim().min(1),
    displayName: z.string().trim().min(1),
  }),
  reason: z.string(),
  changes: z.record(
    z.string(),
    z.object({
      before: z.union([z.string(), z.number(), z.boolean(), z.null()]),
      after: z.union([z.string(), z.number(), z.boolean(), z.null()]),
    }),
  ),
  createdAt: z.string().datetime({ offset: true }),
});
type OrderEditHistoryEntry = z.infer<typeof orderEditHistoryEntrySchema>;

const orderEditItemSnapshotSchema = z.object({
  product_id: z.string().nullable(),
  variant_id: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  sku: z.string().nullable().optional(),
  quantity: z.number(),
  unit_price: z.number(),
  line_note: z.string().nullable().optional(),
});

const ORDER_EDIT_IMPACT_TYPES = new Set<OrderEditHistoryEntry['type']>([
  'INVENTORY_RECONCILIATION',
  'PAYMENT_RECONCILIATION',
  'INVOICE_CORRECTION',
]);

const ORDER_EDIT_ACTIVITY_LABELS = {
  ORDER_ITEMS: 'Order items updated',
  CUSTOMER_INFO: 'Customer information updated',
  SHIPPING_ADDRESS: 'Billing address updated',
  PRICING: 'Order pricing updated',
  ORDER_NOTE: 'Order note updated',
  INVENTORY_RECONCILIATION: 'Inventory reconciled',
  PAYMENT_RECONCILIATION: 'Payment reconciled',
  PAYMENT_METHOD: 'Payment method updated',
  ORDER_DATE: 'Order date updated',
  INVOICE_CORRECTION: 'Invoice correction required',
} as const;

const ORDER_EDIT_FIELD_LABELS: Record<string, string> = {
  items: 'product lines',
  customer_id: 'customer',
  address_id: 'saved address',
  receiver_name: 'customer name',
  email: 'customer email',
  receiver_phone: 'customer phone',
  shipping_address: 'billing address',
  zip_code: 'postcode',
  discount_amount: 'discount',
  shipping_fee: 'shipping fee',
  note: 'order note',
  payment_method: 'payment method',
  created_at: 'order date',
  total_amount: 'order total',
  vat_amount: 'VAT total',
  inventory_delta_units: 'inventory units',
  adjusted_stock_lines: 'stock lines',
  outstanding_balance: 'outstanding balance',
  pending_payment_synced: 'pending payment',
  payment_link_invalidated: 'payment link',
  invoice_revision: 'invoice revision',
  correction_required: 'invoice correction status',
};

const paymentMethodAuditSchema = z.enum([
  'STRIPE',
  'PAYPAL',
  'BANK_TRANSFER',
  'CASH_ON_DELIVERY',
  'CASH',
  'CARD',
  'MIXED',
]);

function formatOrderEditValue(field: string, value: string | number | boolean | null) {
  if (value === null) return 'Not set';

  if (field === 'created_at') {
    if (typeof value !== 'string' && typeof value !== 'number') return String(value);
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : formatDate(date, { showTime: true });
  }

  if (field === 'payment_method') {
    if (value === 'STRIPE') return 'Stripe';
    const method = paymentMethodAuditSchema.safeParse(value);
    return method.success ? getPaymentMethodLabel(method.data) : String(value);
  }

  return String(value);
}

function describeOrderEditField(field: string, change: OrderEditHistoryEntry['changes'][string]) {
  const label = ORDER_EDIT_FIELD_LABELS[field] || field.replaceAll('_', ' ');
  if (field !== 'created_at' && field !== 'payment_method') return label;

  return `${label} (${formatOrderEditValue(field, change.before)} → ${formatOrderEditValue(field, change.after)})`;
}

type OrderItemIdentity = { name: string; sku: string | null };

function orderItemIdentityKey(productId: string | null, variantId: string | null) {
  return `${productId ?? 'unknown'}:${variantId ?? 'default'}`;
}

function parseOrderItemSnapshots(
  value: unknown,
  itemIdentityByKey: ReadonlyMap<string, OrderItemIdentity>,
  itemIdentityByProductId: ReadonlyMap<string, OrderItemIdentity>,
) {
  if (typeof value !== 'string') return [];

  try {
    const parsed = z.array(orderEditItemSnapshotSchema).safeParse(JSON.parse(value));
    if (!parsed.success) return [];

    return parsed.data.map((item) => {
      const identity =
        itemIdentityByKey.get(orderItemIdentityKey(item.product_id, item.variant_id ?? null)) ??
        (item.product_id ? itemIdentityByProductId.get(item.product_id) : undefined);

      return {
        productId: item.product_id,
        variantId: item.variant_id ?? null,
        name: item.name ?? identity?.name ?? null,
        sku: item.sku ?? identity?.sku ?? null,
        quantity: item.quantity,
        unitPrice: item.unit_price,
        lineNote: item.line_note ?? null,
      };
    });
  } catch {
    return [];
  }
}

function belongsToSameOrderEdit(primary: OrderEditHistoryEntry, impact: OrderEditHistoryEntry) {
  return (
    primary.actor.userId === impact.actor.userId &&
    primary.reason === impact.reason &&
    Math.abs(new Date(primary.createdAt).getTime() - new Date(impact.createdAt).getTime()) <= 5_000
  );
}

function appendOrderEditActivities(
  activities: OrderActivity[],
  history: unknown[],
  currentItems: NonNullable<Order['items']>,
) {
  const itemIdentityByKey = new Map(
    currentItems.flatMap((item) =>
      item.product_id
        ? [
            [
              orderItemIdentityKey(item.product_id, item.variant_id ?? null),
              { name: item.name, sku: item.sku ?? null },
            ] as const,
          ]
        : [],
    ),
  );
  const productIdentityCandidates = new Map<string, OrderItemIdentity[]>();
  currentItems.forEach((item) => {
    if (!item.product_id) return;
    const candidates = productIdentityCandidates.get(item.product_id) ?? [];
    candidates.push({ name: item.name, sku: item.sku ?? null });
    productIdentityCandidates.set(item.product_id, candidates);
  });
  const itemIdentityByProductId = new Map(
    [...productIdentityCandidates.entries()].flatMap(([productId, candidates]) => {
      const identities = candidates.filter(
        (identity, index) =>
          candidates.findIndex(
            (candidate) => candidate.name === identity.name && candidate.sku === identity.sku,
          ) === index,
      );

      return identities.length === 1 && identities[0] ? [[productId, identities[0]] as const] : [];
    }),
  );
  const entries = history.flatMap((candidate) => {
    const parsed = orderEditHistoryEntrySchema.safeParse(candidate);
    return parsed.success ? [parsed.data] : [];
  });

  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (!entry) continue;

    const impacts: OrderEditHistoryEntry[] = [];
    if (!ORDER_EDIT_IMPACT_TYPES.has(entry.type)) {
      while (index + 1 < entries.length) {
        const candidate = entries[index + 1];
        if (
          !candidate ||
          !ORDER_EDIT_IMPACT_TYPES.has(candidate.type) ||
          !belongsToSameOrderEdit(entry, candidate)
        ) {
          break;
        }
        impacts.push(candidate);
        index += 1;
      }
    }

    const changedFields = Object.entries(entry.changes).map(([field, change]) =>
      describeOrderEditField(field, change),
    );
    const itemChange = entry.changes.items;
    const beforeItems = parseOrderItemSnapshots(
      itemChange?.before,
      itemIdentityByKey,
      itemIdentityByProductId,
    );
    const afterItems = parseOrderItemSnapshots(
      itemChange?.after,
      itemIdentityByKey,
      itemIdentityByProductId,
    );

    activities.push({
      key: `order-edit-${entry.id}`,
      title: ORDER_EDIT_ACTIVITY_LABELS[entry.type],
      description: `${entry.actor.displayName} updated ${changedFields.join(', ') || 'order data'}.${entry.reason.trim() ? ` Reason: ${entry.reason}` : ''}`,
      timestamp: entry.createdAt,
      tone:
        entry.type === 'ORDER_ITEMS'
          ? 'info'
          : ORDER_EDIT_IMPACT_TYPES.has(entry.type)
            ? 'warning'
            : 'default',
      impacts: impacts.map((impact) => ({
        label: ORDER_EDIT_ACTIVITY_LABELS[impact.type],
        tone: 'warning' as const,
      })),
      itemChanges:
        beforeItems.length || afterItems.length
          ? { before: beforeItems, after: afterItems }
          : undefined,
    });
  }
}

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
    !paymentReady && 'Payment is not paid, partially refunded, or COD.',
  ].filter(Boolean) as string[];

  const warningIssues = [
    !isPickup && !hasShippingAddress && 'Shipping address or postcode is missing.',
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
    appendOrderEditActivities(activities, order.metadata.editHistory, order.items ?? []);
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
    info: 'bg-sky-100 text-sky-500',
    default: 'bg-slate-100 text-slate-500',
  };

  return toneClasses[tone];
}
