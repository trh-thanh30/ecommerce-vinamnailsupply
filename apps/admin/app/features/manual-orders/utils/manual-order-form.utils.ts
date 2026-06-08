import type { AddressSuggestion } from '@/app/features/common/api/common.api';
import type {
  DraftItem,
  FormErrors,
} from '@/app/features/manual-orders/types/manual-order-form.types';
import type { ManualOrderItem, TaxMode } from '@repo/shared';
import type { z } from 'zod';

export function money(value: number) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
  }).format(value || 0);
}

export function toDateInput(value?: string) {
  if (!value) return new Date().toISOString().slice(0, 10);
  return new Date(value).toISOString().slice(0, 10);
}

export function itemKey() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function toPayloadItem(item: DraftItem): ManualOrderItem {
  return {
    product_id: item.product_id,
    variant_id: item.variant_id,
    name: item.name,
    sku: item.sku,
    attributes: item.attributes,
    image_url: item.image_url,
    unit_price: Number(item.unit_price || 0),
    quantity: Number(item.quantity || 1),
    total_price: Number(item.total_price || 0),
    tax_category_id: item.tax_category_id,
    tax_category_code: item.tax_category_code,
    tax_category_name: item.tax_category_name,
    tax_rate: Number(item.tax_rate || 0),
    tax_amount: Number(item.tax_amount || 0),
    tax_label: item.tax_label,
  };
}

export function errorsFromZod(error: z.ZodError): FormErrors {
  return error.issues.reduce<FormErrors>((errors, issue) => {
    const key = issue.path.join('.');
    if (key && !errors[key]) {
      errors[key] = issue.message;
    }
    return errors;
  }, {});
}

export function formatAddressSuggestion(address: AddressSuggestion) {
  return [
    address.address_line1,
    address.address_line2,
    address.city,
    address.state,
    address.country,
  ]
    .filter(Boolean)
    .join(', ');
}

export function calculateItemsVat(items: DraftItem[]) {
  return items.reduce((sum, item) => sum + Number(item.tax_amount || 0), 0);
}

export function calculateGrandTotal({
  subtotal,
  discount,
  shipping,
  vat,
  taxMode,
}: {
  subtotal: number;
  discount: number;
  shipping: number;
  vat: number;
  taxMode: TaxMode;
}) {
  return Math.max(
    subtotal - Number(discount || 0) + Number(shipping || 0) + (taxMode === 'EXCLUDED' ? vat : 0),
    0,
  );
}
