import { fulfillment_method } from '@prisma/client';
import {
  DEFAULT_INVOICE_SETTING_VALUES,
  type InvoiceSetting,
} from '@repo/shared/core';
import type { ProFormaInvoiceRenderContext } from '../invoice/pro-forma-invoice.types';
import { InvoiceTemplateRegistry } from '../invoice/invoice-template.registry';
import { DefaultInvoiceTemplate } from '../invoice/templates/default-invoice.template';
import { ModernInvoiceTemplate } from '../invoice/templates/modern-invoice.template';
import { ProFormaInvoiceTemplate } from '../invoice/templates/pro-forma-invoice.template';
import { ReceiptInvoiceTemplate } from '../invoice/templates/receipt-invoice.template';

const setting = {
  id: 'default',
  ...DEFAULT_INVOICE_SETTING_VALUES,
  created_at: new Date('2026-08-19T00:00:00.000Z'),
  updated_at: new Date('2026-08-19T00:00:00.000Z'),
} satisfies InvoiceSetting;

const context: ProFormaInvoiceRenderContext = {
  setting,
  document: {
    generatedAt: new Date('2026-08-19T10:00:00.000Z'),
    customerName: 'Jane Doe',
    customerEmail: 'jane@example.com',
    customerPhone: '07123456789',
    customerAddress: '1 Test Street, London',
    sellerName: 'Admin Seller',
    sellerPhone: '07000000000',
    fulfillmentMethod: fulfillment_method.SHIPPING,
    subtotal: 20,
    discountAmount: 2,
    shippingFee: 4,
    vatEnabled: true,
    vatAmount: 3.67,
    totalAmount: 22,
    note: 'Quotation valid for seven days',
    items: [
      {
        name: 'Test Product',
        sku: 'TEST-001',
        unitPrice: 10,
        quantity: 2,
        totalPrice: 20,
        lineNote: 'Use the promotional colour set <free>',
      },
    ],
  },
};

describe('ProFormaInvoiceTemplate', () => {
  const template = new ProFormaInvoiceTemplate(
    new InvoiceTemplateRegistry(
      new DefaultInvoiceTemplate(),
      new ReceiptInvoiceTemplate(),
      new ModernInvoiceTemplate(),
    ),
  );

  it('marks the HTML document as a draft and never presents an invoice number', () => {
    const html = template.renderHtml(context);

    expect(html).toContain('PRO FORMA INVOICE');
    expect(html).not.toContain('DRAFT · NOT A TAX INVOICE');
    expect(html).toContain('Invoice number: Not issued');
    expect(html).toContain('does not confirm an order');
    expect(html).not.toContain('ORD000');
    expect(html).not.toContain('INV000');
  });

  it('keeps the same totals and draft warning in the text fallback', () => {
    const lines = template.renderTextLines(context);

    expect(lines).toContain('PRO FORMA INVOICE');
    expect(lines).not.toContain('DRAFT - NOT A TAX INVOICE');
    expect(lines).toContain('Invoice number: Not issued');
    expect(lines).toContainEqual(expect.stringContaining('£22.00'));
    expect(lines).toContain('Note: Use the promotional colour set <free>');
  });

  it('renders and escapes the customer-visible note under its product line', () => {
    const html = template.renderHtml(context);

    expect(html).toContain(
      '<div class="line-note">Use the promotional colour set &lt;free&gt;</div>',
    );
    expect(html).not.toContain('Use the promotional colour set <free>');
  });

  it('uses the selected invoice template layout for the Pro forma document', () => {
    const modernHtml = template.renderHtml({
      ...context,
      setting: { ...setting, template_key: 'modern' },
    });
    const receiptHtml = template.renderHtml({
      ...context,
      setting: { ...setting, template_key: 'receipt' },
    });

    expect(modernHtml).toContain('class="hero"');
    expect(receiptHtml).toContain('class="receipt"');
    expect(modernHtml).toContain('PRO FORMA INVOICE');
    expect(receiptHtml).toContain('PRO FORMA INVOICE');
    expect(modernHtml).toContain('Use the promotional colour set &lt;free&gt;');
    expect(receiptHtml).toContain(
      'Use the promotional colour set &lt;free&gt;',
    );
  });
});
