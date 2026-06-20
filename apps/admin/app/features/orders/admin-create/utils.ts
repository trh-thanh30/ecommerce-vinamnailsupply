import type {
  AdminOrderShippingQuotePayload,
  CreateAdminOrderPayload,
} from '@/app/features/orders/api/order.api';
import { ApiError } from '@repo/shared';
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
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(value || 0);
}

export function createDraftItemKey() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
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
  return {
    ...form,
    invoice_number: form.invoice_number.trim().toUpperCase() || undefined,
    address_id: form.address_id || undefined,
    address_line2: form.address_line2 || undefined,
    state: form.state || undefined,
    note: form.note || undefined,
    items: items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
  };
}
