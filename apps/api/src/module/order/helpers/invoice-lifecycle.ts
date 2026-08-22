import { isInvoiceCorrectionRequired } from './invoice-correction';

export const INVOICE_STATUS = {
  ISSUED: 'ISSUED',
  NOT_ISSUED: 'NOT_ISSUED',
} as const;

export type InvoiceLifecycleStatus =
  (typeof INVOICE_STATUS)[keyof typeof INVOICE_STATUS];

export function canCustomerDownloadInvoice(order: {
  invoice_number: string | null;
  metadata?: unknown;
}) {
  const metadata =
    order.metadata &&
    typeof order.metadata === 'object' &&
    !Array.isArray(order.metadata)
      ? order.metadata
      : undefined;
  const invoiceEmail =
    metadata &&
    'invoiceEmail' in metadata &&
    metadata.invoiceEmail &&
    typeof metadata.invoiceEmail === 'object' &&
    !Array.isArray(metadata.invoiceEmail)
      ? metadata.invoiceEmail
      : undefined;

  return Boolean(
    order.invoice_number?.trim() &&
    invoiceEmail &&
    'status' in invoiceEmail &&
    invoiceEmail.status === 'SENT' &&
    'invoiceNumber' in invoiceEmail &&
    invoiceEmail.invoiceNumber === order.invoice_number &&
    !isInvoiceCorrectionRequired(metadata),
  );
}

export function withInvoiceStatus<T extends { invoice_number: string | null }>(
  order: T,
): T & { invoice_status: InvoiceLifecycleStatus } {
  return {
    ...order,
    invoice_status: order.invoice_number?.trim()
      ? INVOICE_STATUS.ISSUED
      : INVOICE_STATUS.NOT_ISSUED,
  };
}

export function toCustomerOrder<
  T extends { invoice_number: string | null; metadata?: unknown },
>(order: T) {
  const customerOrder = { ...order };
  delete customerOrder.metadata;

  return {
    ...withInvoiceStatus(customerOrder),
    can_download_invoice: canCustomerDownloadInvoice(order),
  };
}
