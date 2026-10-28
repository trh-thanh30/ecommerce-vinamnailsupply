import type {
  InvoiceTemplateKey,
  InvoiceSetting,
  PaymentSummaryInput,
} from '@repo/shared/core';
import type { OrderRepository } from '../../repositories/order.repository';

export type { InvoiceTemplateKey, InvoiceSetting };

export type InvoicePdfFormat = 'A4' | 'THERMAL_80';

export function resolveInvoicePdfFormatFromTemplate(
  templateKey?: string,
): InvoicePdfFormat {
  return templateKey === 'receipt' ? 'THERMAL_80' : 'A4';
}

export type InvoiceOrder = Awaited<
  ReturnType<OrderRepository['findInvoiceByCode']>
>;

export interface InvoiceTemplateOrder {
  invoice_number: string | null;
  created_at: Date | string | number;
  receiver_name?: string | null;
  receiver_phone?: string | null;
  email?: string | null;
  shipping_address?: string | null;
  zip_code?: string | null;
  fulfillment_method?: string | null;
  seller_name?: string | null;
  seller_phone?: string | null;
  subtotal: unknown;
  discount_amount: unknown;
  shipping_fee: unknown;
  vat_enabled: boolean;
  vat_amount: unknown;
  vat_label?: string | null;
  total_amount: unknown;
  address?: {
    first_name?: string | null;
    last_name?: string | null;
    phone?: string | null;
    address_line1?: string | null;
    address_line2?: string | null;
    city?: string | null;
    state?: string | null;
    postal_code?: string | null;
    country?: string | null;
  } | null;
  customer?: {
    username?: string | null;
    email?: string | null;
    user?: { full_name?: string | null } | null;
  } | null;
  payments: PaymentSummaryInput[];
  items: Array<{
    name: string;
    sku?: string | null;
    unit_price: unknown;
    quantity: number;
    total_price: unknown;
    line_note?: string | null;
  }>;
}

export interface InvoiceRenderContext {
  order: InvoiceTemplateOrder;
  setting: InvoiceSetting;
  hidePaymentBlock?: boolean;
  format?: InvoicePdfFormat;
}

export interface InvoiceTemplate {
  readonly key: InvoiceTemplateKey;
  renderHtml(context: InvoiceRenderContext): string;
  renderTextLines(context: InvoiceRenderContext): string[];
}
