import { DEFAULT_INVOICE_SETTING_VALUES } from '@repo/shared/core';
import { DefaultInvoiceTemplate } from '../invoice/templates/default-invoice.template';
import { ModernInvoiceTemplate } from '../invoice/templates/modern-invoice.template';
import { ReceiptInvoiceTemplate } from '../invoice/templates/receipt-invoice.template';

const order = {
  invoice_number: 'ORD000001',
  created_at: new Date('2026-08-21T10:00:00.000Z'),
  receiver_name: 'Customer',
  receiver_phone: null,
  email: 'customer@example.com',
  shipping_address: '1 Test Street',
  zip_code: 'SW1A 1AA',
  fulfillment_method: 'SHIPPING',
  seller_name: null,
  seller_phone: null,
  subtotal: 10,
  discount_amount: 0,
  shipping_fee: 0,
  vat_enabled: false,
  vat_amount: 0,
  vat_label: 'VAT',
  total_amount: 10,
  address: null,
  customer: null,
  payments: [],
  items: [
    {
      name: 'Promotional product',
      sku: 'PROMO-001',
      unit_price: 10,
      quantity: 1,
      total_price: 10,
      line_note: 'Free colour set <customer choice>',
    },
  ],
};

const setting = {
  id: 'setting-id',
  ...DEFAULT_INVOICE_SETTING_VALUES,
  created_at: new Date(),
  updated_at: new Date(),
};

describe('invoice line note', () => {
  it.each([
    new DefaultInvoiceTemplate(),
    new ModernInvoiceTemplate(),
    new ReceiptInvoiceTemplate(),
  ])('$key template renders and safely escapes each item note', (template) => {
    const context = { order, setting } as never;
    const lines = template.renderTextLines(context);
    const html = template.renderHtml(context);

    expect(lines).toContain('Note: Free colour set <customer choice>');
    expect(html).toContain(
      '<div class="line-note">Free colour set &lt;customer choice&gt;</div>',
    );
    expect(html).not.toContain('Free colour set <customer choice>');
  });
});
