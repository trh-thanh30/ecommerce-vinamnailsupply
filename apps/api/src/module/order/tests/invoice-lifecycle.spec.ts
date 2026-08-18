import {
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
