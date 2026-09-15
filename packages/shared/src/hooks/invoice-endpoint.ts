export type InvoiceScope = 'admin' | 'customer';

export interface InvoiceEndpointInput {
  orderCode: string;
  scope?: InvoiceScope;
  endpoint?: string;
}

export function buildInvoiceEndpoint({
  orderCode,
  scope = 'customer',
  endpoint,
}: InvoiceEndpointInput) {
  if (endpoint) {
    return endpoint;
  }

  const encodedOrderCode = encodeURIComponent(orderCode);
  const path =
    scope === 'admin'
      ? `/order/admin/${encodedOrderCode}/invoice.pdf`
      : `/order/code/${encodedOrderCode}/invoice.pdf`;

  return path;
}
