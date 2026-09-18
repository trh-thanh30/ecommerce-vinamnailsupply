import type { UpdateAdminOrderPayload } from '@/app/features/orders/api/order.api';
import type { AdminOrderEditorField } from '@/app/features/orders/admin-editor/model/controller';
import type { AdminOrderEditorInitialState } from '@/app/features/orders/admin-editor/hooks/use-admin-order-editor-state';
import type {
  AdminOrderFormState,
  DraftItem,
} from '@/app/features/orders/admin-editor/model/types';
import { toIsoDateTime } from '@/app/features/orders/admin-editor/utils/utils';
import type { AdminOrderEditCapability, Order, PaymentMethod } from '@repo/shared';

const EDITABLE_PAYMENT_METHODS = new Set<PaymentMethod>([
  'CASH',
  'CARD',
  'BANK_TRANSFER',
  'STRIPE',
  'CASH_ON_DELIVERY',
]);

function resolvePaymentState(order: Order) {
  const payments = (order.payments ?? []).filter((payment) => payment.status !== 'DUPLICATE');
  const latest = payments[0];
  const activePayments = latest?.group_ref
    ? payments.filter((payment) => payment.group_ref === latest.group_ref)
    : latest
      ? [latest]
      : [];
  const paymentMethods = [...new Set(activePayments.map((payment) => payment.payment_method))];
  const paymentType =
    paymentMethods.length > 1
      ? 'MIXED'
      : paymentMethods[0] && EDITABLE_PAYMENT_METHODS.has(paymentMethods[0])
        ? paymentMethods[0]
        : order.fulfillment_method === 'PICKUP'
          ? 'CASH'
          : 'CASH_ON_DELIVERY';

  return {
    payment_type: paymentType as AdminOrderFormState['payment_type'],
    payment_allocations: {
      CASH: activePayments
        .filter((payment) => payment.payment_method === 'CASH')
        .reduce((sum, payment) => sum + Number(payment.amount), 0),
      CARD: activePayments
        .filter((payment) => payment.payment_method === 'CARD')
        .reduce((sum, payment) => sum + Number(payment.amount), 0),
      BANK_TRANSFER: activePayments
        .filter((payment) => payment.payment_method === 'BANK_TRANSFER')
        .reduce((sum, payment) => sum + Number(payment.amount), 0),
    },
  };
}

function mapOrderItem(item: NonNullable<Order['items']>[number]): DraftItem {
  const unitPrice = Number(item.unit_price);

  return {
    key: `order-item-${item.id}`,
    order_item_id: item.id,
    product_id: item.product_id ?? '',
    variant_id: item.variant_id ?? null,
    label: item.name,
    name: item.name,
    sku: item.sku ?? null,
    image_url: item.image_url ?? null,
    attributes: item.attributes ?? null,
    unit_price: unitPrice,
    normal_unit_price: unitPrice,
    wholesale_unit_price: unitPrice,
    wholesale_available: false,
    catalog_unit_price: unitPrice,
    quantity: item.quantity,
    quantity_available: item.quantity,
    line_note: item.line_note ?? '',
    tax_category_id: item.tax_category_id ?? null,
    tax_category_code: item.tax_category_code ?? null,
    tax_category_name: item.tax_category_name ?? null,
    tax_rate: Number(item.tax_rate ?? 0),
    tax_label: item.tax_label ?? 'VAT',
  };
}

export function mapOrderToEditorInitialState(order: Order): AdminOrderEditorInitialState {
  const customerName =
    order.receiver_name || order.customer?.user?.full_name || order.user?.full_name || '';
  const email = order.email || order.customer?.email || order.customer?.user?.email || '';
  const items = (order.items ?? []).map(mapOrderItem);

  return {
    form: {
      fulfillment_method: order.fulfillment_method ?? 'SHIPPING',
      invoice_number: order.invoice_number ?? '',
      seller_name: order.seller_name ?? '',
      seller_phone: order.seller_phone ?? '',
      created_at: new Date(order.created_at).toISOString(),
      customer_id: order.customer_id ?? '',
      address_id: order.address_id ?? '',
      receiver_name: customerName,
      email,
      receiver_phone: order.receiver_phone ?? '',
      shipping_address: order.shipping_address ?? '',
      zip_code: order.zip_code ?? '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      country: 'United Kingdom',
      postal_code: order.zip_code ?? '',
      save_address: false,
      discount_amount: Number(order.discount_amount),
      shipping_fee: Number(order.shipping_fee),
      ...resolvePaymentState(order),
      note: order.note ?? '',
    },
    items,
    priceBook: 'WHOLESALE',
  };
}

export function buildUpdateAdminOrderPayload({
  order,
  form,
  items,
  editReason,
  canEditField,
}: {
  order: Order;
  form: AdminOrderFormState;
  items: DraftItem[];
  editReason: string;
  canEditField: (field: AdminOrderEditorField) => boolean;
}): UpdateAdminOrderPayload {
  const payload: UpdateAdminOrderPayload = {
    expected_updated_at: new Date(order.updated_at).toISOString(),
    ...(editReason.trim() ? { edit_reason: editReason.trim() } : {}),
  };

  if (canEditField('items')) {
    payload.items = items.map((item) => ({
      ...(item.order_item_id ? { order_item_id: item.order_item_id } : {}),
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      line_note: item.line_note.trim() || null,
    }));
  }
  if (canEditField('customer_id')) payload.customer_id = form.customer_id || null;
  if (canEditField('address_id')) payload.address_id = form.address_id || null;
  if (canEditField('receiver_name')) payload.receiver_name = form.receiver_name || null;
  if (canEditField('email')) payload.email = form.email || null;
  if (canEditField('receiver_phone')) payload.receiver_phone = form.receiver_phone || null;
  if (canEditField('shipping_address')) {
    payload.shipping_address = form.shipping_address || null;
  }
  if (canEditField('zip_code')) payload.zip_code = form.zip_code || null;
  if (canEditField('discount_amount')) payload.discount_amount = form.discount_amount;
  if (canEditField('shipping_fee')) payload.shipping_fee = form.shipping_fee;
  if (canEditField('note')) payload.note = form.note || null;
  if (canEditField('created_at')) payload.created_at = toIsoDateTime(form.created_at);
  if (
    canEditField('payment_method') &&
    ['CASH', 'CARD', 'BANK_TRANSFER', 'CASH_ON_DELIVERY'].includes(form.payment_type)
  ) {
    payload.payment_method = form.payment_type as UpdateAdminOrderPayload['payment_method'];
  }

  return payload;
}

export function createAdminOrderEditFieldGuard(capability: AdminOrderEditCapability) {
  const editableFields = new Set(capability.editable_fields);

  return (field: AdminOrderEditorField) => editableFields.has(field);
}
