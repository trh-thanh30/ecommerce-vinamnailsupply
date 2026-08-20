import { STORE_TIME_ZONE } from './date';

export const DEFAULT_SELLER_NAME = 'Admin';
export const DEFAULT_SELLER_PHONE = '+44 73 8370 8370';
export const UNISSUED_INVOICE_LABEL = 'Not issued';

export function calculateInvoiceNetAmount(grandTotal: unknown, vatAmount: unknown) {
  const total = Number(grandTotal ?? 0);
  const vat = Number(vatAmount ?? 0);
  const totalPence = Number.isFinite(total) ? Math.round(total * 100) : 0;
  const vatPence = Number.isFinite(vat) ? Math.round(vat * 100) : 0;

  return Math.max(0, totalPence - vatPence) / 100;
}

export function formatInvoiceDocumentDate(
  order: { created_at: Date | string | number },
  options: Intl.DateTimeFormatOptions = {},
) {
  return new Date(order.created_at).toLocaleDateString('en-GB', {
    ...options,
    timeZone: STORE_TIME_ZONE,
  });
}

export function resolveInvoiceNumber(invoiceNumber: string | null | undefined) {
  return invoiceNumber?.trim() || UNISSUED_INVOICE_LABEL;
}

export function resolveOrderDisplayNumber(order: { order_code: string }) {
  return order.order_code;
}

export function isInvoiceIssued(order: { invoice_number?: string | null }) {
  return Boolean(order.invoice_number?.trim());
}

export function isInvoiceEmailQueuedForNumber(
  invoiceEmail: { invoiceNumber?: string | null } | null | undefined,
  invoiceNumber: string | null | undefined,
) {
  const queuedInvoiceNumber = invoiceEmail?.invoiceNumber?.trim();
  const currentInvoiceNumber = invoiceNumber?.trim();

  return Boolean(
    queuedInvoiceNumber && currentInvoiceNumber && queuedInvoiceNumber === currentInvoiceNumber,
  );
}

export function isInvoiceEmailSentForNumber(
  invoiceEmail: { invoiceNumber?: string | null; status?: string | null } | null | undefined,
  invoiceNumber: string | null | undefined,
) {
  return (
    invoiceEmail?.status === 'SENT' && isInvoiceEmailQueuedForNumber(invoiceEmail, invoiceNumber)
  );
}

export function shouldPollInvoiceEmail(
  invoiceEmail:
    | {
        status?: string | null;
        trackingId?: string | null;
        lastQueuedAt?: string | null;
      }
    | null
    | undefined,
  now = Date.now(),
  maxAgeMs = 5 * 60 * 1000,
) {
  if (
    invoiceEmail?.status !== 'QUEUED' ||
    !invoiceEmail.trackingId?.trim() ||
    !invoiceEmail.lastQueuedAt
  ) {
    return false;
  }

  const queuedAt = Date.parse(invoiceEmail.lastQueuedAt);
  return Number.isFinite(queuedAt) && now - queuedAt >= 0 && now - queuedAt < maxAgeMs;
}

export function sanitizeInvoiceFilenameSegment(invoiceNumber: string) {
  const sanitized = invoiceNumber
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '');

  return sanitized || 'invoice';
}
