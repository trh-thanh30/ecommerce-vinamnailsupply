import {
  calculateIncludedVat,
  DEFAULT_TEMPLATE_COLORS,
  getVatLabel,
  isVatVisible,
  type InvoiceTemplateColorMap,
  type InvoiceTemplateKey,
  type InvoiceSetting,
} from '@repo/shared';
import { InvoiceRenderContext } from './invoice.types';

export function getInvoiceCustomerInfo({
  order,
}: Pick<InvoiceRenderContext, 'order'>) {
  const customerName =
    order.receiver_name ||
    [order.address?.first_name, order.address?.last_name]
      .filter(Boolean)
      .join(' ') ||
    order.customer.user?.full_name ||
    order.customer.username;
  const phone = order.receiver_phone || order.address?.phone || '';
  const address =
    order.shipping_address ||
    [order.address?.address_line1, order.address?.city, order.zip_code]
      .filter(Boolean)
      .join(', ');

  return { customerName, phone, address };
}

export function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function escapeCss(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#111827';
}

export function escapeCssFont(value: string) {
  return `"${value.replace(/["\\]/g, '')}"`;
}

export function formatMoney(value: unknown) {
  return `£${Number(value).toFixed(2)}`;
}

export function getInvoiceVatLine({
  order,
  vatSetting,
}: Pick<InvoiceRenderContext, 'order' | 'vatSetting'>) {
  if (!isVatVisible(vatSetting)) {
    return null;
  }

  return {
    label: getVatLabel(vatSetting),
    amount: calculateIncludedVat(
      Number(order.total_amount),
      vatSetting?.vat_rate,
    ),
  };
}

export function truncate(value: string, maxLength: number) {
  return value.length > maxLength
    ? `${value.slice(0, maxLength - 3)}...`
    : value;
}

/** Resolve the correct color palette for the given template from a setting object. */
export function resolveTemplateColors(
  setting: InvoiceSetting,
  templateKey: InvoiceTemplateKey,
): { primary: string; secondary: string; accent: string } {
  const colors = setting.template_colors as InvoiceTemplateColorMap | undefined;
  return colors?.[templateKey] ?? DEFAULT_TEMPLATE_COLORS[templateKey];
}
