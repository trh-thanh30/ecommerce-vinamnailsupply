import {
  DEFAULT_INVOICE_SETTING_VALUES,
  formatDate,
  formatInvoiceDocumentDate,
} from '@repo/shared/core';
import { DefaultInvoiceTemplate } from '../invoice/templates/default-invoice.template';
import { ModernInvoiceTemplate } from '../invoice/templates/modern-invoice.template';
import { ReceiptInvoiceTemplate } from '../invoice/templates/receipt-invoice.template';

const order = {
  created_at: new Date('2026-08-10T23:30:00.000Z'),
  invoice_issued_at: new Date('2026-08-20T12:00:00.000Z'),
  delivered_at: new Date('2026-08-22T12:00:00.000Z'),
  invoice_number: 'INV000123',
  receiver_name: 'Customer',
  receiver_phone: null,
  shipping_address: '1 Test Street',
  fulfillment_method: 'SHIPPING',
  email: 'customer@example.com',
  address: null,
  customer: null,
  seller_name: null,
  seller_phone: null,
  items: [],
  payments: [
    {
      payment_method: 'CARD',
      status: 'PAID',
      amount: 26,
      group_ref: null,
    },
  ],
  subtotal: 18,
  discount_amount: 0,
  shipping_fee: 8,
  vat_enabled: true,
  vat_amount: 4.33,
  vat_label: 'VAT',
  total_amount: 26,
};

const setting = {
  id: 'setting-id',
  ...DEFAULT_INVOICE_SETTING_VALUES,
  created_at: new Date(),
  updated_at: new Date(),
};

describe('invoice document date', () => {
  it('formats the order timestamp in the Europe/London store timezone', () => {
    expect(formatDate('2026-08-20T17:05:00.000Z', { showTime: true })).toBe(
      'August 20, 2026 at 18:05',
    );
  });

  it('uses the UK order date instead of the invoice issuance date', () => {
    expect(formatInvoiceDocumentDate(order)).toBe('11/08/2026');
  });

  it.each([
    new DefaultInvoiceTemplate(),
    new ModernInvoiceTemplate(),
    new ReceiptInvoiceTemplate(),
  ])('$key template renders the order date', (template) => {
    const lines = template.renderTextLines({ order, setting } as never);

    expect(lines).toContain('Date: 11/08/2026');
    expect(lines).not.toContain('Date: 20/08/2026');
    expect(lines).not.toContain('Date: 22/08/2026');
  });

  it.each([
    new DefaultInvoiceTemplate(),
    new ModernInvoiceTemplate(),
    new ReceiptInvoiceTemplate(),
  ])('$key template omits payment status', (template) => {
    const lines = template.renderTextLines({ order, setting } as never);

    expect(lines).not.toContainEqual(expect.stringContaining('Status:'));
  });

  it.each([
    new DefaultInvoiceTemplate(),
    new ModernInvoiceTemplate(),
    new ReceiptInvoiceTemplate(),
  ])('$key template renders NET as Grand minus VAT', (template) => {
    const context = { order, setting } as never;
    const lines = template.renderTextLines(context);
    const html = template.renderHtml(context);

    expect(lines).toContainEqual(expect.stringMatching(/NET:\s+£21\.67/));
    expect(html).toContain('class="total-row net"');
    expect(html).toContain('£21.67');
  });
});
