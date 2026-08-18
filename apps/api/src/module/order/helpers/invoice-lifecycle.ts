export const INVOICE_STATUS = {
  ISSUED: 'ISSUED',
  NOT_ISSUED: 'NOT_ISSUED',
} as const;

export type InvoiceLifecycleStatus =
  (typeof INVOICE_STATUS)[keyof typeof INVOICE_STATUS];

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
