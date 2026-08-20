import { isInvoiceEmailQueuedForNumber } from '@repo/shared/core';

describe('invoice email state', () => {
  it('only treats metadata for the current invoice number as a resend', () => {
    const audit = { invoiceNumber: 'INV000001' };

    expect(isInvoiceEmailQueuedForNumber(audit, 'INV000001')).toBe(true);
    expect(isInvoiceEmailQueuedForNumber(audit, 'INV000002')).toBe(false);
    expect(isInvoiceEmailQueuedForNumber(audit, null)).toBe(false);
    expect(isInvoiceEmailQueuedForNumber(undefined, 'INV000001')).toBe(false);
  });
});
