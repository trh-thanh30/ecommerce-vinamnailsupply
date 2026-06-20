export function resolveInvoiceNumber(invoiceNumber: string | null | undefined, orderCode: string) {
  return invoiceNumber?.trim() || orderCode;
}
