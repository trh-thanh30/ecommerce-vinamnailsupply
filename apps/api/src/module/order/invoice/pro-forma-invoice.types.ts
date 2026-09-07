import type { fulfillment_method } from '@prisma/client';
import type { InvoicePdfFormat, InvoiceSetting } from './invoice.types';

export interface ProFormaInvoiceItem {
  name: string;
  sku: string | null;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  lineNote: string | null;
}

export interface ProFormaInvoiceDocument {
  generatedAt: Date;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  sellerName: string;
  sellerPhone: string;
  fulfillmentMethod: fulfillment_method;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  vatEnabled: boolean;
  vatAmount: number;
  totalAmount: number;
  note: string | null;
  items: ProFormaInvoiceItem[];
}

export interface ProFormaInvoiceRenderContext {
  document: ProFormaInvoiceDocument;
  setting: InvoiceSetting;
  format?: InvoicePdfFormat;
}
