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

export const INVOICE_COLOR_PRESETS = [
  {
    id: 'professional',
    label: 'Professional',
    colors: { primary: '#1E3A8A', secondary: '#64748B', accent: '#F1F5F9' },
  },
  {
    id: 'luxury',
    label: 'Luxury Gold',
    colors: { primary: '#000000', secondary: '#B8860B', accent: '#FAFAFA' },
  },
  {
    id: 'rose',
    label: 'Rose Garden',
    colors: { primary: '#EC4899', secondary: '#8B5CF6', accent: '#FDF2F8' },
  },
  {
    id: 'midnight',
    label: 'Midnight Gold',
    colors: { primary: '#1C1917', secondary: '#CA8A04', accent: '#FAFAF9' },
  },
  {
    id: 'ocean',
    label: 'Ocean Royal',
    colors: { primary: '#1E3A8A', secondary: '#CA8A04', accent: '#F8FAFC' },
  },
  {
    id: 'forest',
    label: 'Forest Zen',
    colors: { primary: '#064E3B', secondary: '#D97706', accent: '#F0FDF4' },
  },
  {
    id: 'sweet',
    label: 'Sweet Beauty',
    colors: { primary: '#F472B6', secondary: '#A78BFA', accent: '#FFF1F2' },
  },
] as const;

/** Colors for a single template */
export interface InvoiceTemplateColors {
  primary: string;
  secondary: string;
  accent: string;
  /** Index signature required for Prisma JSON field compatibility */
  [key: string]: string;
}

/** Per-template color map — one entry per template key */
export type InvoiceTemplateColorMap = {
  [K in InvoiceTemplateKey]: InvoiceTemplateColors;
} & { [key: string]: InvoiceTemplateColors };

export const DEFAULT_TEMPLATE_COLORS: InvoiceTemplateColorMap = {
  default: { primary: '#111827', secondary: '#6B7280', accent: '#F3F4F6' },
  modern: { primary: '#111827', secondary: '#6B7280', accent: '#F3F4F6' },
  receipt: { primary: '#111827', secondary: '#6B7280', accent: '#F3F4F6' },
};

export const DEFAULT_INVOICE_SETTING_VALUES = {
  template_key: 'default' as InvoiceTemplateKey,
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
  template_colors: DEFAULT_TEMPLATE_COLORS,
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
  /** Per-template color palettes */
  template_colors: InvoiceTemplateColorMap;
  font_family: string;
  show_sku: boolean;
  show_payment_status: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export type UpdateInvoiceSettingPayload = Omit<InvoiceSetting, 'id' | 'created_at' | 'updated_at'>;
