import { order_status } from '@prisma/client';
import { ConflictError, ForbiddenError } from 'app/common/response';
import { OrderInvoiceService } from '../services/order-invoice.service';

describe('OrderInvoiceService', () => {
  const unissuedOrder = {
    id: 'order-id',
    order_code: 'ORD000001',
    invoice_number: null,
    invoice_issued_at: null,
    status: order_status.PENDING,
  };

  function buildService(repository: Record<string, jest.Mock>) {
    const invoiceTemplateRegistry = { get: jest.fn() };
    return new OrderInvoiceService(
      repository as never,
      { getSetting: jest.fn() } as never,
      invoiceTemplateRegistry as never,
      { createHtmlPdf: jest.fn() } as never,
      {
        publicApiUrl: 'https://api.example.com',
        tokenSecret: 'test-secret',
        defaultTemplate: 'classic',
      } as never,
    );
  }

  it('uses the thermal receipt renderer when receipt is selected in settings', async () => {
    const template = {
      renderHtml: jest.fn().mockReturnValue('<receipt />'),
      renderTextLines: jest.fn().mockReturnValue(['receipt']),
    };
    const registry = { get: jest.fn().mockReturnValue(template) };
    const renderer = {
      createHtmlPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF')),
    };
    const service = new OrderInvoiceService(
      {
        findInvoiceByCode: jest.fn().mockResolvedValue({
          id: 'order-id',
          order_code: 'ORD000001',
          invoice_number: 'INV000001',
          metadata: null,
        }),
      } as never,
      {
        getSetting: jest.fn().mockResolvedValue({ template_key: 'receipt' }),
      } as never,
      registry as never,
      renderer as never,
      { defaultTemplate: 'default', tokenSecret: 'secret' } as never,
    );

    await service.generateAdminInvoicePdf('ORD000001');

    expect(registry.get).toHaveBeenCalledWith('receipt');
    expect(template.renderHtml).toHaveBeenCalledWith(
      expect.objectContaining({ format: 'THERMAL_80' }),
    );
    expect(renderer.createHtmlPdf).toHaveBeenCalledWith(
      '<receipt />',
      'THERMAL_80',
    );
  });

  it('uses A4 when a non-receipt template is selected in settings', async () => {
    const template = {
      renderHtml: jest.fn().mockReturnValue('<modern />'),
      renderTextLines: jest.fn().mockReturnValue(['modern']),
    };
    const registry = { get: jest.fn().mockReturnValue(template) };
    const renderer = {
      createHtmlPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF')),
    };
    const service = new OrderInvoiceService(
      {
        findInvoiceByCode: jest.fn().mockResolvedValue({
          id: 'order-id',
          order_code: 'ORD000001',
          invoice_number: 'INV000001',
          metadata: null,
        }),
      } as never,
      {
        getSetting: jest.fn().mockResolvedValue({ template_key: 'modern' }),
      } as never,
      registry as never,
      renderer as never,
      { defaultTemplate: 'default', tokenSecret: 'secret' } as never,
    );

    await service.generateAdminInvoicePdf('ORD000001');

    expect(registry.get).toHaveBeenCalledWith('modern');
    expect(template.renderHtml).toHaveBeenCalledWith(
      expect.objectContaining({ format: 'A4' }),
    );
    expect(renderer.createHtmlPdf).toHaveBeenCalledWith('<modern />', 'A4');
  });

  it('does not generate an admin PDF before the invoice has been issued', async () => {
    const service = buildService({
      findInvoiceByCode: jest.fn().mockResolvedValue(unissuedOrder),
    });

    await expect(
      service.generateAdminInvoicePdf('ORD000001'),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('does not generate a customer PDF before the invoice has been issued', async () => {
    const service = buildService({
      findInvoiceByCodeForCustomer: jest.fn().mockResolvedValue(unissuedOrder),
    });

    await expect(
      service.generateCustomerInvoicePdf('ORD000001', 'customer-id'),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('does not generate a customer PDF before the current invoice email was sent', async () => {
    const service = buildService({
      findInvoiceByCodeForCustomer: jest.fn().mockResolvedValue({
        ...unissuedOrder,
        invoice_number: 'INV000001',
        metadata: {
          invoiceEmail: {
            status: 'QUEUED',
            invoiceNumber: 'INV000001',
          },
        },
      }),
    });

    await expect(
      service.generateCustomerInvoicePdf('ORD000001', 'customer-id'),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('does not generate a signed-link PDF before the invoice has been issued', async () => {
    const service = buildService({
      findInvoiceByCode: jest.fn().mockResolvedValue(unissuedOrder),
    });
    const downloadUrl = service.buildDownloadUrl(
      unissuedOrder.id,
      unissuedOrder.order_code,
    );
    const token = new URL(downloadUrl).searchParams.get('token');

    await expect(
      service.generateInvoicePdf(unissuedOrder.order_code, token!),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('blocks an old signed link after the issued invoice becomes stale', async () => {
    const staleOrder = {
      ...unissuedOrder,
      invoice_number: 'INV000001',
      metadata: {
        invoiceEmail: {
          status: 'STALE',
          invoiceNumber: 'INV000001',
          revisionId: 'revision-1',
        },
        invoiceCorrection: { revisionId: 'revision-2' },
      },
    };
    const service = buildService({
      findInvoiceByCode: jest.fn().mockResolvedValue(staleOrder),
    });
    const downloadUrl = service.buildDownloadUrl(
      staleOrder.id,
      staleOrder.order_code,
    );
    const token = new URL(downloadUrl).searchParams.get('token');

    await expect(
      service.generateInvoicePdf(staleOrder.order_code, token!),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('keeps an old revision link blocked after the corrected invoice is sent', async () => {
    const correctedOrder = {
      ...unissuedOrder,
      invoice_number: 'INV000001',
      metadata: {
        invoiceEmail: {
          status: 'SENT',
          invoiceNumber: 'INV000001',
          revisionId: 'revision-2',
        },
        invoiceCorrection: { revisionId: 'revision-2' },
      },
    };
    const service = buildService({
      findInvoiceByCode: jest.fn().mockResolvedValue(correctedOrder),
    });
    const oldDownloadUrl = service.buildDownloadUrl(
      correctedOrder.id,
      correctedOrder.order_code,
      'revision-1',
    );
    const oldToken = new URL(oldDownloadUrl).searchParams.get('token');

    await expect(
      service.generateInvoicePdf(correctedOrder.order_code, oldToken!),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
