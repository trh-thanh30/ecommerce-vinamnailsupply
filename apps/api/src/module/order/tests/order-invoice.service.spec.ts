import { order_status } from '@prisma/client';
import { ConflictError } from 'app/common/response';
import { OrderInvoiceService } from '../order-invoice.service';

describe('OrderInvoiceService', () => {
  it('does not generate a PDF before the invoice has been issued', async () => {
    const repository = {
      findInvoiceByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD000001',
        invoice_number: null,
        invoice_issued_at: null,
        status: order_status.PENDING,
      }),
    };
    const service = new OrderInvoiceService(
      repository as never,
      { getSetting: jest.fn() } as never,
      { get: jest.fn() } as never,
      { createHtmlPdf: jest.fn() } as never,
      {
        publicApiUrl: 'https://api.example.com',
        tokenSecret: 'test-secret',
        defaultTemplate: 'classic',
      } as never,
    );

    await expect(
      service.generateAdminInvoicePdf('ORD000001'),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});
