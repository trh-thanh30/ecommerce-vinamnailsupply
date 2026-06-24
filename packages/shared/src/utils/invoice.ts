export const DEFAULT_SELLER_NAME = 'Admin';
export const DEFAULT_SELLER_PHONE = '+44 73 8370 8370';

export function resolveInvoiceNumber(invoiceNumber: string | null | undefined, orderCode: string) {
  return invoiceNumber?.trim() || orderCode;
}

export function sanitizeInvoiceFilenameSegment(invoiceNumber: string) {
  const sanitized = invoiceNumber
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '');

  return sanitized || 'invoice';
}
