import type { UpdateAdminOrderDto } from '../dto/update-admin-order.dto';
import { payment_status } from '@prisma/client';

const EDIT_FIELDS = new Set([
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
  'note',
  'payment_method',
  'created_at',
]);

export const ADMIN_ORDER_COMMERCIAL_FIELDS = new Set([
  'items',
  'discount_amount',
  'shipping_fee',
]);

export const ADMIN_ORDER_INVOICE_FIELDS: ReadonlySet<string> = new Set([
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
  'payment_method',
  'created_at',
]);

export function isAdminOrderInvoiceField(
  field: string,
): field is AdminOrderEditField {
  return ADMIN_ORDER_INVOICE_FIELDS.has(field);
}

export type AdminOrderEditField = Exclude<
  keyof UpdateAdminOrderDto,
  'expected_updated_at' | 'edit_reason'
>;

type ComparableOrderItem = {
  id: string;
  product_id: string | null;
  variant_id: string | null;
  quantity: number;
  unit_price: unknown;
  line_note: string | null;
};

type ComparableOrder = {
  items: ComparableOrderItem[];
  customer_id: string | null;
  address_id: string | null;
  receiver_name: string | null;
  email: string | null;
  receiver_phone: string | null;
  shipping_address: string | null;
  zip_code: string | null;
  discount_amount: unknown;
  shipping_fee: unknown;
  note: string | null;
  created_at?: Date;
  fulfillment_method?: string;
  payments?: Array<{ status: payment_status; payment_method: string }>;
};

function isAdminOrderEditField(field: string): field is AdminOrderEditField {
  return EDIT_FIELDS.has(field);
}

export function getAdminOrderChangedFields(
  order: ComparableOrder,
  dto: UpdateAdminOrderDto,
): AdminOrderEditField[] {
  return Object.keys(dto)
    .filter(isAdminOrderEditField)
    .filter((field) => dto[field] !== undefined)
    .filter((field) => {
      if (field === 'items') {
        return adminOrderItemsChanged(order.items, dto.items);
      }

      if (field === 'created_at') {
        return (
          new Date(dto.created_at!).getTime() !== order.created_at?.getTime()
        );
      }

      if (field === 'payment_method') {
        const activePayment = order.payments?.find(
          (payment) => payment.status !== payment_status.DUPLICATE,
        );
        const currentMethod =
          activePayment?.payment_method ??
          (order.fulfillment_method === 'PICKUP' ? 'CASH' : 'CASH_ON_DELIVERY');
        return dto.payment_method !== currentMethod;
      }

      const requestedValue = dto[field];
      const currentValue = order[field];

      if (field === 'discount_amount' || field === 'shipping_fee') {
        return Number(requestedValue) !== Number(currentValue);
      }

      return (requestedValue ?? null) !== (currentValue ?? null);
    });
}

export function adminOrderItemsChanged(
  currentItems: ComparableOrderItem[],
  requestedItems?: UpdateAdminOrderDto['items'],
) {
  if (!requestedItems) return false;

  const current = currentItems.map((item) => ({
    order_item_id: item.id,
    product_id: item.product_id,
    variant_id: item.variant_id,
    quantity: item.quantity,
    unit_price: Number(item.unit_price),
    line_note: item.line_note ?? null,
  }));
  const requested = requestedItems.map((item) => ({
    order_item_id: item.order_item_id ?? null,
    product_id: item.product_id,
    variant_id: item.variant_id ?? null,
    quantity: item.quantity,
    unit_price: Number(item.unit_price),
    line_note: item.line_note ?? null,
  }));

  return JSON.stringify(current) !== JSON.stringify(requested);
}
