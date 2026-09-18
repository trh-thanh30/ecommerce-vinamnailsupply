import {
  order_refund_summary_status,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import type { AdminOrderEditCapability } from '@repo/shared';

export const FULL_ORDER_EDITABLE_FIELDS = [
  'items',
  'customer_id',
  'address_id',
  'receiver_name',
  'email',
  'receiver_phone',
  'shipping_address',
  'zip_code',
  'discount_amount',
  'shipping_fee',
  'created_at',
  'note',
] as const;

export const LIMITED_ORDER_EDITABLE_FIELDS = [
  'customer_id',
  'address_id',
  'receiver_name',
  'email',
  'receiver_phone',
  'shipping_address',
  'zip_code',
  'note',
  'created_at',
] as const;

export const EDITABLE_MANUAL_PAYMENT_METHODS = [
  payment_method.CASH,
  payment_method.CARD,
  payment_method.BANK_TRANSFER,
  payment_method.CASH_ON_DELIVERY,
] as const;

export function getEditableOrderPayment(order: EditPolicyOrder) {
  const payments = (order.payments ?? []).filter(
    (candidate) => candidate.status !== payment_status.DUPLICATE,
  );
  const latest = payments[0];
  if (!latest) return null;
  const active = latest.group_ref
    ? payments.filter((candidate) => candidate.group_ref === latest.group_ref)
    : [latest];
  if (
    active.length !== 1 ||
    !EDITABLE_MANUAL_PAYMENT_METHODS.includes(
      latest.payment_method as (typeof EDITABLE_MANUAL_PAYMENT_METHODS)[number],
    ) ||
    latest.status === payment_status.REFUNDED ||
    latest.status === payment_status.PARTIALLY_REFUNDED ||
    latest.payment_intent_id ||
    latest.checkout_session_id ||
    latest.gateway_ref ||
    latest.client_secret ||
    latest.payment_link_url
  ) {
    return undefined;
  }
  return latest;
}

type EditPolicyOrder = {
  status: order_status;
  refund_status: order_refund_summary_status;
  invoice_number?: string | null;
  payments?: Array<{
    id?: string;
    status: payment_status;
    payment_method?: payment_method;
    group_ref?: string | null;
    payment_intent_id?: string | null;
    checkout_session_id?: string | null;
    gateway_ref?: string | null;
    client_secret?: string | null;
    payment_link_url?: string | null;
  }>;
};

const INVENTORY_PROCESSED_STATUSES = new Set<order_status>([
  order_status.PROCESSING,
  order_status.SHIPPING,
  order_status.DELIVERED,
]);

const LIMITED_EDIT_STATUSES = new Set<order_status>([
  order_status.SHIPPING,
  order_status.DELIVERED,
  order_status.PARTIALLY_REFUNDED,
  order_status.REFUNDED,
]);

export function getAdminOrderEditCapability(
  order: EditPolicyOrder,
): AdminOrderEditCapability {
  const warnings: string[] = [];
  const hasRefund =
    order.refund_status !== order_refund_summary_status.NONE ||
    order.status === order_status.PARTIALLY_REFUNDED ||
    order.status === order_status.REFUNDED;
  const inventory = INVENTORY_PROCESSED_STATUSES.has(order.status);
  const payment = Boolean(
    order.payments?.some(
      (candidate) => candidate.status !== payment_status.DUPLICATE,
    ),
  );
  const invoice = Boolean(order.invoice_number?.trim());

  if (order.status === order_status.CANCELLED) {
    return {
      can_edit: false,
      blocked_reason: 'Undo cancellation before editing this order.',
      editable_fields: [],
      impacts: { inventory, payment, invoice },
      warnings: ['Cancelled orders cannot be edited.'],
    };
  }

  const limited = hasRefund || LIMITED_EDIT_STATUSES.has(order.status);
  const editablePayment = getEditableOrderPayment(order);

  if (hasRefund) {
    warnings.push(
      'Refunded orders only allow customer, address, order date, and internal note updates.',
    );
  } else if (limited) {
    warnings.push(
      'Orders in shipping or delivered states do not allow commercial changes.',
    );
  }

  if (inventory) {
    warnings.push('Product changes may require an inventory adjustment.');
  }
  if (payment) {
    warnings.push('Pricing changes may require a payment adjustment.');
  }
  if (invoice) {
    warnings.push('Commercial changes may require an invoice correction.');
  }

  return {
    can_edit: true,
    blocked_reason: null,
    editable_fields: [
      ...(limited ? LIMITED_ORDER_EDITABLE_FIELDS : FULL_ORDER_EDITABLE_FIELDS),
      ...(!hasRefund &&
      editablePayment !== undefined &&
      (!limited || editablePayment !== null)
        ? ['payment_method']
        : []),
    ],
    impacts: { inventory, payment, invoice },
    warnings,
  };
}
