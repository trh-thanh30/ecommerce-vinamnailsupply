import { Prisma, order_status, tax_mode } from '@prisma/client';
import {
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  sanitizeInvoiceFilenameSegment,
} from '@repo/shared/core';
import {
  getInvoiceCustomerInfo,
  getInvoicePaymentSummary,
  getInvoiceVatLine,
  getPaymentBreakdownTextLines,
  renderPaymentBreakdownHtml,
} from '../invoice/invoice-template.utils';

const order = {
  id: 'order-id',
  order_code: 'ORD000001',
  invoice_number: 'ORD000001',
  customer_id: 'customer-id',
  address_id: null,
  coupon_id: null,
  status: order_status.PENDING,
  receiver_name: 'Customer',
  email: null,
  receiver_phone: '0123456789',
  shipping_address: 'Address',
  zip_code: 'AB12CD',
  subtotal: new Prisma.Decimal(392),
  discount_amount: new Prisma.Decimal(0),
  shipping_fee: new Prisma.Decimal(0),
  vat_amount: new Prisma.Decimal(65.33),
  vat_rate: new Prisma.Decimal(20),
  vat_enabled: true,
  vat_label: 'VAT',
  tax_mode: tax_mode.INCLUDED,
  total_amount: new Prisma.Decimal(392),
  note: null,
  cancel_reason: null,
  confirmed_at: null,
  shipped_at: null,
  delivered_at: null,
  created_at: new Date('2026-05-20T00:00:00.000Z'),
  updated_at: new Date('2026-05-20T00:00:00.000Z'),
  address: null,
  payments: [],
  items: [],
  customer: null,
} as any;

describe('getInvoiceCustomerInfo', () => {
  it('uses a captured customer address for a pickup order', () => {
    expect(
      getInvoiceCustomerInfo({
        order: {
          ...order,
          fulfillment_method: 'PICKUP',
          shipping_address: '1 Pickup Street, London',
        },
      }),
    ).toEqual(
      expect.objectContaining({ address: '1 Pickup Street, London, AB12CD' }),
    );
  });

  it('appends the address postal code to a captured shipping address', () => {
    expect(
      getInvoiceCustomerInfo({
        order: {
          ...order,
          shipping_address:
            "St George's Shopping centre, 91 Fishergate, Preston, United Kingdom",
          zip_code: 'OTHER',
          address: { postal_code: 'PR1 2AB' },
        },
      }).address,
    ).toBe(
      "St George's Shopping centre, 91 Fishergate, Preston, United Kingdom, PR1 2AB",
    );
  });

  it('does not append a postcode already present in the shipping address', () => {
    expect(
      getInvoiceCustomerInfo({
        order: {
          ...order,
          shipping_address: '91 Fishergate, Preston, PR1 2AB',
          address: { postal_code: 'PR1 2AB' },
        },
      }).address,
    ).toBe('91 Fishergate, Preston, PR1 2AB');
  });

  it('uses the pickup label when no customer address was captured', () => {
    expect(
      getInvoiceCustomerInfo({
        order: {
          ...order,
          fulfillment_method: 'PICKUP',
          shipping_address: null,
          zip_code: null,
          address: null,
        },
      }),
    ).toEqual(expect.objectContaining({ address: 'In-store pickup' }));
  });
});

describe('getInvoiceVatLine', () => {
  it('uses the VAT snapshot stored on the order', () => {
    expect(getInvoiceVatLine({ order })).toEqual({
      label: 'VAT',
      amount: 65.33,
    });
  });

  it('does not render the synthetic 0% order rate used for mixed VAT rates', () => {
    expect(
      getInvoiceVatLine({
        order: { ...order, vat_rate: new Prisma.Decimal(0) },
      }),
    ).toEqual({
      label: 'VAT',
      amount: 65.33,
    });
  });

  it('does not show VAT when the snapshot is disabled', () => {
    expect(
      getInvoiceVatLine({ order: { ...order, vat_enabled: false } }),
    ).toBeNull();
  });

  it('does not show VAT when the snapshot amount is zero', () => {
    expect(
      getInvoiceVatLine({
        order: { ...order, vat_amount: new Prisma.Decimal(0) },
      }),
    ).toBeNull();
  });
});

describe('resolveInvoiceNumber', () => {
  it('always uses the technical order code as the order display number', () => {
    expect(
      resolveOrderDisplayNumber({
        invoice_number: 'INV-2026-0001',
        order_code: 'ORD000001',
      }),
    ).toBe('ORD000001');
  });

  it('keeps the technical order code as a fallback for legacy data', () => {
    expect(
      resolveOrderDisplayNumber({
        invoice_number: null,
        order_code: 'ORD000001',
      }),
    ).toBe('ORD000001');
  });

  it('does not present an order code as an unissued invoice number', () => {
    expect(resolveInvoiceNumber(null)).toBe('Not issued');
  });

  it('sanitizes slashes before an invoice number is used as a filename', () => {
    expect(sanitizeInvoiceFilenameSegment('INV/2026/0001')).toBe(
      'INV-2026-0001',
    );
  });
});

describe('invoice payment breakdown', () => {
  const mixedOrder = {
    ...order,
    total_amount: new Prisma.Decimal(100),
    payments: [
      {
        payment_method: 'CASH',
        status: 'PAID',
        amount: new Prisma.Decimal(25),
        group_ref: 'mixed-invoice',
      },
      {
        payment_method: 'CARD',
        status: 'PAID',
        amount: new Prisma.Decimal(75),
        group_ref: 'mixed-invoice',
      },
    ],
  };

  it('renders every mixed allocation in text and HTML output', () => {
    const summary = getInvoicePaymentSummary({ order: mixedOrder });

    expect(getPaymentBreakdownTextLines(summary, 'Payment', 42)).toEqual([
      expect.stringContaining('Payment - Cash:'),
      expect.stringContaining('Payment - Card:'),
    ]);
    expect(renderPaymentBreakdownHtml(summary, 'Payment')).toContain(
      'Payment - Cash',
    );
    expect(renderPaymentBreakdownHtml(summary, 'Payment')).toContain(
      'Payment - Card',
    );
  });
});
