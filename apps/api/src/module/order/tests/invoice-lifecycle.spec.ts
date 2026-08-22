import {
  canCustomerDownloadInvoice,
  INVOICE_STATUS,
  withInvoiceStatus,
} from '../helpers/invoice-lifecycle';

describe('withInvoiceStatus', () => {
  it('marks an order with a real invoice number as issued', () => {
    expect(
      withInvoiceStatus({ id: 'order-id', invoice_number: 'INV000001' }),
    ).toEqual({
      id: 'order-id',
      invoice_number: 'INV000001',
      invoice_status: INVOICE_STATUS.ISSUED,
    });
  });

  it('marks an order without an invoice number as not issued', () => {
    expect(withInvoiceStatus({ id: 'order-id', invoice_number: null })).toEqual(
      {
        id: 'order-id',
        invoice_number: null,
        invoice_status: INVOICE_STATUS.NOT_ISSUED,
      },
    );
  });
});

describe('canCustomerDownloadInvoice', () => {
  const sentInvoiceEmail = {
    status: 'SENT',
    invoiceNumber: 'INV000001',
  };

  it('allows the delivered invoice when no correction is pending', () => {
    expect(
      canCustomerDownloadInvoice({
        invoice_number: 'INV000001',
        metadata: { invoiceEmail: sentInvoiceEmail },
      }),
    ).toBe(true);
  });

  it('blocks a previously delivered invoice after an order correction', () => {
    expect(
      canCustomerDownloadInvoice({
        invoice_number: 'INV000001',
        metadata: {
          invoiceEmail: sentInvoiceEmail,
          invoiceCorrection: { revisionId: 'revision-2' },
        },
      }),
    ).toBe(false);
  });

  it('allows the invoice again after the current correction revision is delivered', () => {
    expect(
      canCustomerDownloadInvoice({
        invoice_number: 'INV000001',
        metadata: {
          invoiceEmail: { ...sentInvoiceEmail, revisionId: 'revision-2' },
          invoiceCorrection: { revisionId: 'revision-2' },
        },
      }),
    ).toBe(true);
  });
});
