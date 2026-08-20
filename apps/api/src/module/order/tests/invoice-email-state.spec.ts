import {
  isInvoiceEmailQueuedForNumber,
  isInvoiceEmailSentForNumber,
  shouldPollInvoiceEmail,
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

  it('polls only a recent tracked queued attempt', () => {
    const now = Date.parse('2026-08-20T10:05:00.000Z');

    expect(
      shouldPollInvoiceEmail(
        {
          status: 'QUEUED',
          trackingId: 'tracking-id',
          lastQueuedAt: '2026-08-20T10:04:00.000Z',
        },
        now,
      ),
    ).toBe(true);
    expect(
      shouldPollInvoiceEmail(
        {
          status: 'QUEUED',
          trackingId: 'tracking-id',
          lastQueuedAt: '2026-08-20T09:00:00.000Z',
        },
        now,
      ),
    ).toBe(false);
    expect(
      shouldPollInvoiceEmail(
        { status: 'QUEUED', lastQueuedAt: '2026-08-20T10:04:00.000Z' },
        now,
      ),
    ).toBe(false);
  });
});
