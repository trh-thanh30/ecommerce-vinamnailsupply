import {
  getInvoiceCorrectionRevision,
  isInvoiceCorrectionRequired,
  markInvoiceCorrectionRequired,
  requireInvoiceCorrection,
} from '../helpers/invoice-correction';

describe('invoice correction metadata', () => {
  it('invalidates the previous delivery attempt and preserves unrelated metadata', () => {
    const result = markInvoiceCorrectionRequired(
      {
        source: 'admin',
        invoiceEmail: {
          status: 'SENT',
          trackingId: 'old-tracking-id',
          invoiceNumber: 'INV000001',
          lastQueuedAt: '2026-08-20T01:00:00.000Z',
        },
      },
      {
        revisionId: 'revision-2',
        invoiceNumber: 'INV000001',
        actor: {
          id: 'admin-id',
          email: 'admin@example.com',
          full_name: 'Admin User',
        },
        reason: 'Customer corrected their billing address',
        changedFields: ['shipping_address', 'zip_code'],
        requiredAt: new Date('2026-08-22T10:30:00.000Z'),
      },
    );

    expect(result).toEqual(
      expect.objectContaining({
        source: 'admin',
        invoiceEmail: {
          status: 'STALE',
          invoiceNumber: 'INV000001',
          lastQueuedAt: '2026-08-20T01:00:00.000Z',
          staleAt: '2026-08-22T10:30:00.000Z',
          staleReason: 'ORDER_EDITED_AFTER_INVOICE_ISSUED',
        },
        invoiceCorrection: {
          revisionId: 'revision-2',
          invoiceNumber: 'INV000001',
          requiredAt: '2026-08-22T10:30:00.000Z',
          requiredBy: {
            userId: 'admin-id',
            displayName: 'Admin User',
          },
          reason: 'Customer corrected their billing address',
          changedFields: ['shipping_address', 'zip_code'],
        },
      }),
    );
    expect(result.invoiceEmail).not.toHaveProperty('trackingId');
    expect(getInvoiceCorrectionRevision(result)).toBe('revision-2');
  });

  it('appends an invoice correction audit entry with the same revision', () => {
    const result = requireInvoiceCorrection(null, {
      revisionId: 'revision-3',
      invoiceNumber: 'INV000001',
      actor: {
        id: 'admin-id',
        email: 'admin@example.com',
        full_name: 'Admin User',
      },
      reason: 'Correct invoice lines',
      changedFields: ['items'],
      requiredAt: new Date('2026-08-22T11:00:00.000Z'),
    });

    expect(result.invoiceCorrection).toEqual(
      expect.objectContaining({ revisionId: 'revision-3' }),
    );
    expect(result.editHistory).toEqual([
      expect.objectContaining({
        type: 'INVOICE_CORRECTION',
        changes: expect.objectContaining({
          invoice_revision: { before: null, after: 'revision-3' },
          correction_required: { before: false, after: true },
        }),
      }),
    ]);
    expect(isInvoiceCorrectionRequired(result)).toBe(true);
  });

  it('recognizes a correction as delivered only for its current revision', () => {
    expect(
      isInvoiceCorrectionRequired({
        invoiceCorrection: { revisionId: 'revision-3' },
        invoiceEmail: { status: 'SENT', revisionId: 'revision-3' },
      }),
    ).toBe(false);
    expect(
      isInvoiceCorrectionRequired({
        invoiceCorrection: { revisionId: 'revision-3' },
        invoiceEmail: { status: 'SENT', revisionId: 'revision-2' },
      }),
    ).toBe(true);
  });
});
