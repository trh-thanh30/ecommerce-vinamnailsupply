import {
  DEFAULT_TEMPLATE_COLORS,
  getVatLabel,
  summarizePayments,
  DEFAULT_SELLER_NAME,
  DEFAULT_SELLER_PHONE,
  type PaymentSummary,
  type InvoiceTemplateColorMap,
  type InvoiceTemplateKey,
  type InvoiceSetting,
} from '@repo/shared/core';
import { InvoiceRenderContext } from './types/invoice.types';

export function getInvoiceCustomerInfo({
  order,
}: Pick<InvoiceRenderContext, 'order'>) {
  const customerName =
    order.receiver_name ||
    [order.address?.first_name, order.address?.last_name]
      .filter(Boolean)
      .join(' ') ||
    order.customer?.user?.full_name ||
    order.customer?.username ||
    'Walk-in customer';
  const phone = order.receiver_phone || order.address?.phone || '';
  const postalCode =
    order.address?.postal_code?.trim() || order.zip_code?.trim() || '';
  const baseAddress =
    order.shipping_address ||
    [
      order.address?.address_line1,
      order.address?.address_line2,
      order.address?.city,
      order.address?.state,
      order.address?.country,
    ]
      .filter(Boolean)
      .join(', ') ||
    (order.fulfillment_method === 'PICKUP' ? 'In-store pickup' : '');
  const normalizedPostalCode = postalCode
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
  const normalizedAddress = baseAddress
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
  const address =
    postalCode && !normalizedAddress.includes(normalizedPostalCode)
      ? [baseAddress, postalCode].filter(Boolean).join(', ')
      : baseAddress;
  const email = order.email || order.customer?.email || '';

  return { customerName, phone, address, email };
}

export function getInvoiceSellerInfo({
  order,
}: Pick<InvoiceRenderContext, 'order'>) {
  const sellerName = order.seller_name || DEFAULT_SELLER_NAME;
  const sellerPhone = order.seller_phone || DEFAULT_SELLER_PHONE;
  return { sellerName, sellerPhone };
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

export function getInvoicePaymentSummary({
  order,
}: Pick<InvoiceRenderContext, 'order'>) {
  return summarizePayments(order.payments, order.total_amount);
}

export function formatInvoicePaymentMethod(
  method: PaymentSummary['allocations'][number]['method'],
) {
  switch (method) {
    case 'CASH':
      return 'Cash';
    case 'CARD':
    case 'STRIPE':
      return 'Card';
    case 'BANK_TRANSFER':
      return 'Bank transfer';
    case 'CASH_ON_DELIVERY':
      return 'Cash on delivery';
    case 'PAYPAL':
      return 'PayPal';
  }
}

export function getPaymentBreakdownTextLines(
  summary: PaymentSummary,
  paymentLabel: string,
  labelWidth: number,
) {
  return summary.allocations.map((allocation) => {
    const method = formatInvoicePaymentMethod(allocation.method);
    const label = summary.isMixed
      ? `${paymentLabel} - ${method}:`
      : `${paymentLabel}: ${method}`;

    return `${label.padStart(labelWidth)} ${formatMoney(allocation.amount).padStart(12)}`;
  });
}

export function renderPaymentBreakdownHtml(
  summary: PaymentSummary,
  paymentLabel: string,
) {
  return summary.allocations
    .map((allocation) => {
      const method = formatInvoicePaymentMethod(allocation.method);
      const label = summary.isMixed
        ? `${paymentLabel} - ${method}`
        : `${paymentLabel}: ${method}`;

      return `<div class="total-row payment-row"><span>${escapeHtml(label)}</span><span>${formatMoney(allocation.amount)}</span></div>`;
    })
    .join('');
}

export function getInvoiceVatLine({
  order,
}: Pick<InvoiceRenderContext, 'order'>) {
  const vatAmount = Number(order.vat_amount ?? 0);

  if (!order.vat_enabled || vatAmount <= 0) {
    return null;
  }

  return {
    label: getVatLabel({ vat_label: order.vat_label }),
    amount: vatAmount,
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
