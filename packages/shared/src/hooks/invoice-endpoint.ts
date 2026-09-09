export type InvoiceScope = 'admin' | 'customer';
export type InvoicePdfFormat = 'A4' | 'THERMAL_80';

export interface InvoiceEndpointInput {
  orderCode: string;
  scope?: InvoiceScope;
  endpoint?: string;
  format?: InvoicePdfFormat;
}

export function buildInvoiceEndpoint({
  orderCode,
  scope = 'customer',
  endpoint,
  format,
}: InvoiceEndpointInput) {
  if (endpoint) {
    return endpoint;
  }

  const encodedOrderCode = encodeURIComponent(orderCode);
  const path =
    scope === 'admin'
      ? `/order/admin/${encodedOrderCode}/invoice.pdf`
      : `/order/code/${encodedOrderCode}/invoice.pdf`;

  return `${path}${format === 'THERMAL_80' ? '?format=THERMAL_80' : ''}`;
}
