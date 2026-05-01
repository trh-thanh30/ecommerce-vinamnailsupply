export const INVOICE_TEMPLATE_KEYS = ['default', 'receipt', 'modern'] as const;

export type InvoiceTemplateKey = (typeof INVOICE_TEMPLATE_KEYS)[number];

export const INVOICE_TEMPLATE_OPTIONS: Array<{
  value: InvoiceTemplateKey;
  label: string;
  description: string;
}> = [
  {
    value: 'default',
    label: 'Default',
    description: 'Classic A4 invoice with full order details.',
  },
  {
    value: 'receipt',
    label: 'Receipt',
    description: 'Narrow receipt-style layout for compact PDFs.',
  },
  {
    value: 'modern',
    label: 'Modern',
    description: 'Clean statement layout with stronger totals and customer blocks.',
  },
];

export const INVOICE_FONT_OPTIONS = [
  'Arial',
  'Helvetica',
  'Georgia',
  'Times New Roman',
  'Verdana',
] as const;

export const DEFAULT_INVOICE_SETTING_VALUES = {
  template_key: 'default',
  brand_name: 'Moonshie Gel & Polish',
  logo_url: null,
  business_address: 'Regent Street, Liverpool, United Kingdom, L3 7BN',
  contact_email: 'vinamsupply@gmail.com',
  seller_name: 'Moonshie Gel & Polish',
  footer_note: 'This invoice was generated electronically.',
  payment_note: null,
  invoice_title: 'INVOICE',
  invoice_number_label: 'No',
  invoice_date_label: 'Date',
  customer_label: 'Customer',
  payment_label: 'Payment',
  products_label: 'Products',
  price_label: 'Price',
  quantity_label: 'Qty',
  amount_label: 'Amount',
  subtotal_label: 'Subtotal',
  discount_label: 'Discount',
  shipping_label: 'Shipping',
  grand_total_label: 'Grand',
  sold_by_label: 'Sold by',
  primary_color: '#111827',
  secondary_color: '#6b7280',
  accent_color: '#f3f4f6',
  font_family: 'Arial',
  show_sku: true,
  show_payment_status: true,
} satisfies Omit<InvoiceSetting, 'id' | 'created_at' | 'updated_at'>;

export interface InvoiceSetting {
  id: string;
  template_key: InvoiceTemplateKey;
  brand_name: string;
  logo_url?: string | null;
  business_address: string;
  contact_email: string;
  seller_name: string;
  footer_note: string;
  payment_note?: string | null;
  invoice_title: string;
  invoice_number_label: string;
  invoice_date_label: string;
  customer_label: string;
  payment_label: string;
  products_label: string;
  price_label: string;
  quantity_label: string;
  amount_label: string;
  subtotal_label: string;
  discount_label: string;
  shipping_label: string;
  grand_total_label: string;
  sold_by_label: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  font_family: string;
  show_sku: boolean;
  show_payment_status: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export type UpdateInvoiceSettingPayload = Omit<InvoiceSetting, 'id' | 'created_at' | 'updated_at'>;
