import {
  isInvoiceEmailQueuedForNumber,
  isInvoiceEmailSentForNumber,
} from '@repo/shared/core';

describe('invoice email state', () => {
  it('only treats metadata for the current invoice number as a resend', () => {
    const audit = { invoiceNumber: 'INV000001' };

    expect(isInvoiceEmailQueuedForNumber(audit, 'INV000001')).toBe(true);
    expect(isInvoiceEmailQueuedForNumber(audit, 'INV000002')).toBe(false);
    expect(isInvoiceEmailQueuedForNumber(audit, null)).toBe(false);
    expect(isInvoiceEmailQueuedForNumber(undefined, 'INV000001')).toBe(false);
  });

  it('only exposes an invoice sent by the worker for the current invoice number', () => {
    expect(
      isInvoiceEmailSentForNumber(
        { invoiceNumber: 'INV000001', status: 'SENT' },
        'INV000001',
      ),
    ).toBe(true);
    expect(
      isInvoiceEmailSentForNumber(
        { invoiceNumber: 'INV000001', status: 'QUEUED' },
        'INV000001',
      ),
    ).toBe(false);
    expect(
      isInvoiceEmailSentForNumber(
        { invoiceNumber: 'INV000001', status: 'SENT' },
        'INV000002',
      ),
    ).toBe(false);
  });
});
