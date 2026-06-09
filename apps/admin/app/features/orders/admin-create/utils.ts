import type {
  ConfirmAdminOrderPayload,
  CreateAdminOrderPayload,
} from '@/app/features/orders/api/order.api';
import { ApiError } from '@repo/shared';
import type {
  AdminOrderConfirmationState,
  AdminOrderCreateErrors,
  AdminOrderFormState,
  DraftItem,
} from './types';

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

export function buildCreateAdminOrderPayload(
  form: AdminOrderFormState,
  items: DraftItem[],
): CreateAdminOrderPayload {
  return {
    ...form,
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

export function buildConfirmAdminOrderPayload(
  confirmation: AdminOrderConfirmationState,
): ConfirmAdminOrderPayload {
  return {
    order_status: confirmation.order_status,
    payment_status: confirmation.payment_status,
    payment_method: confirmation.payment_method,
    transaction_id: confirmation.transaction_id.trim() || undefined,
    paid_at: confirmation.payment_status === 'PAID' ? new Date().toISOString() : undefined,
  };
}
