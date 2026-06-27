import type {
  AdminOrderShippingQuotePayload,
  CreateAdminOrderPayload,
} from '@/app/features/orders/api/order.api';
import { ApiError, calculateIncludedVat } from '@repo/shared';
import type { AdminOrderCreateErrors, AdminOrderFormState, DraftItem } from './types';

const REQUIRED_SHIPPING_ADDRESS_FIELDS: Array<{
  key: keyof Pick<
    AdminOrderFormState,
    'address_line1' | 'city' | 'postal_code' | 'country' | 'shipping_address'
  >;
  label: string;
}> = [
  { key: 'address_line1', label: 'Address line 1' },
  { key: 'city', label: 'City' },
  { key: 'postal_code', label: 'Postcode' },
  { key: 'country', label: 'Country' },
  { key: 'shipping_address', label: 'Shipping details' },
];

export function money(value: number) {
  const roundedValue = Math.ceil((value || 0) * 100) / 100;
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(roundedValue);
}

export function calculateAdminOrderIncludedVat(items: DraftItem[], grandTotal: number) {
  if (!items.length || grandTotal <= 0) return 0;

  const itemRates = new Set(items.map((item) => Number(item.tax_rate || 0)));
  const positiveRates = [...itemRates].filter((rate) => rate > 0);

  if (itemRates.size !== 1 || positiveRates.length !== 1) {
    return 0;
  }

  return calculateIncludedVat(grandTotal, positiveRates[0]);
}

export function createDraftItemKey() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toIsoDateTime(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message;
  return error instanceof Error ? error.message : fallback;
}

export function mapValidationErrors(
  issues: Array<{ path: Array<string | number>; message: string }>,
) {
  return issues.reduce<AdminOrderCreateErrors>((nextErrors, issue) => {
    const key = issue.path.join('.');
    if (key) nextErrors[key] = issue.message;
    return nextErrors;
  }, {});
}

export function validationSummary(
  issues: Array<{ path: Array<string | number>; message: string }>,
) {
  const messages = Array.from(new Set(issues.map((issue) => issue.message).filter(Boolean)));

  if (messages.length === 0) {
    return 'Please check the highlighted fields';
  }

  const visibleMessages = messages.slice(0, 3);
  const remainingCount = messages.length - visibleMessages.length;

  return remainingCount > 0
    ? `${visibleMessages.join(', ')} and ${remainingCount} more`
    : visibleMessages.join(', ');
}

export function getMissingShippingAddressFields(form: AdminOrderFormState) {
  return REQUIRED_SHIPPING_ADDRESS_FIELDS.filter(({ key }) => !String(form[key] || '').trim()).map(
    ({ label }) => label,
  );
}

export function buildAdminOrderShippingQuotePayload(
  form: AdminOrderFormState,
  items: DraftItem[],
): AdminOrderShippingQuotePayload {
  return {
    address_line1: form.address_line1,
    city: form.city,
    postal_code: form.postal_code,
    country: form.country,
    shipping_address: form.shipping_address || undefined,
    items: items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
  };
}

export function buildCreateAdminOrderPayload(
  form: AdminOrderFormState,
  items: DraftItem[],
): CreateAdminOrderPayload {
  const { payment_type, payment_allocations, ...orderFields } = form;
  const allocations = (
    [
      ['CASH', payment_allocations.CASH],
      ['CARD', payment_allocations.CARD],
      ['BANK_TRANSFER', payment_allocations.BANK_TRANSFER],
    ] as const
  )
    .filter(([, amount]) => amount > 0)
    .map(([method, amount]) => ({ method, amount }));

  return {
    ...orderFields,
    customer_id: form.customer_id || undefined,
    invoice_number: form.invoice_number.trim().toUpperCase() || undefined,
    seller_name: form.seller_name.trim() || undefined,
    seller_phone: form.seller_phone.trim() || undefined,
    created_at: toIsoDateTime(form.created_at),
    address_id: form.fulfillment_method === 'SHIPPING' ? form.address_id || undefined : undefined,
    receiver_name: form.receiver_name || undefined,
    shipping_address:
      form.fulfillment_method === 'SHIPPING' ? form.shipping_address || undefined : undefined,
    zip_code: form.fulfillment_method === 'SHIPPING' ? form.zip_code || undefined : undefined,
    address_line1:
      form.fulfillment_method === 'SHIPPING' ? form.address_line1 || undefined : undefined,
    address_line2:
      form.fulfillment_method === 'SHIPPING' ? form.address_line2 || undefined : undefined,
    city: form.fulfillment_method === 'SHIPPING' ? form.city || undefined : undefined,
    state: form.fulfillment_method === 'SHIPPING' ? form.state || undefined : undefined,
    country: form.fulfillment_method === 'SHIPPING' ? form.country || undefined : undefined,
    postal_code: form.fulfillment_method === 'SHIPPING' ? form.postal_code || undefined : undefined,
    save_address: form.fulfillment_method === 'SHIPPING' && form.save_address,
    shipping_fee: form.fulfillment_method === 'PICKUP' ? 0 : form.shipping_fee,
    note: form.note || undefined,
    payment: {
      type: payment_type,
      allocations: payment_type === 'MIXED' ? allocations : undefined,
    },
    items: items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
  };
}
export const PAYMENT_METHOD_OPTIONS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'STRIPE', label: 'Stripe payment link' },
  { value: 'MIXED', label: 'Mix' },
  { value: 'CASH_ON_DELIVERY', label: 'Cash on delivery' },
] as const;

export const MIXED_PAYMENT_FIELDS = [
  { method: 'CASH', label: 'Cash amount' },
  { method: 'CARD', label: 'Card amount' },
  { method: 'BANK_TRANSFER', label: 'Bank transfer amount' },
] as const;
