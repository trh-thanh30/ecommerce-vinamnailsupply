import { Logger } from '@nestjs/common';
import { fulfillment_method } from '@prisma/client';
import type { CreateAdminOrderDto } from '../dto/create-admin-order.dto';
import { ProFormaInvoiceService } from '../services/pro-forma-invoice.service';

const dto = {
  fulfillment_method: fulfillment_method.SHIPPING,
  customer_id: 'customer-id',
  save_address: true,
  receiver_name: 'Jane Doe',
  email: 'jane@example.com',
  receiver_phone: '07123456789',
  shipping_address: '1 Test Street, London, SW1A 1AA',
  zip_code: 'SW1A 1AA',
  address_line1: '1 Test Street',
  city: 'London',
  country: 'United Kingdom',
  postal_code: 'SW1A 1AA',
  discount_amount: 5,
  shipping_fee: 4,
  items: [
    {
      product_id: 'product-id',
      variant_id: null,
      quantity: 2,
      unit_price: 10,
    },
  ],
} as CreateAdminOrderDto;

const calculation = {
  subtotal: 20,
  discountAmount: 5,
  shippingFee: 4,
  vatEnabled: true,
  vatRate: 20,
  vatAmount: 3.17,
  totalAmount: 19,
  items: [
    {
      productId: 'product-id',
      variantId: null,
      name: 'Test Product',
      sku: 'TEST-001',
      attributes: {},
      imageUrl: null,
      unitPrice: 10,
      quantity: 2,
      totalPrice: 20,
      lineNote: 'Customer-visible line note',
      taxCategoryId: 'tax-id',
      taxCategoryCode: 'STANDARD',
      taxCategoryName: 'Standard VAT',
      taxRate: 20,
      taxAmount: 2.5,
      taxLabel: 'VAT' as const,
    },
  ],
};

function buildService(options?: {
  htmlRenderingFails?: boolean;
  templateKey?: 'default' | 'modern' | 'receipt';
}) {
  const calculationService = {
    calculate: jest.fn().mockResolvedValue(calculation),
  };
  const setting = {
    template_key: options?.templateKey ?? 'default',
    brand_name: 'Test Store',
    business_address: 'Store address',
    contact_email: 'store@example.com',
    seller_name: 'Store seller',
  };
  const invoiceSettingService = {
    getSettingReadOnly: jest.fn().mockResolvedValue(setting),
  };
  const template = {
    renderHtml: jest.fn().mockReturnValue('<h1>PRO FORMA INVOICE</h1>'),
    renderTextLines: jest.fn().mockReturnValue(['PRO FORMA INVOICE']),
  };
  const pdfRenderer = {
    createHtmlPdf: options?.htmlRenderingFails
      ? jest.fn().mockRejectedValue(new Error('renderer unavailable'))
      : jest.fn().mockResolvedValue(Buffer.from('%PDF-html')),
    createSimplePdf: jest.fn().mockReturnValue(Buffer.from('%PDF-simple')),
  };
  const service = new ProFormaInvoiceService(
    calculationService as never,
    invoiceSettingService as never,
    template as never,
    pdfRenderer as never,
  );

  return {
    service,
    calculationService,
    invoiceSettingService,
    template,
    pdfRenderer,
  };
}

describe('ProFormaInvoiceService', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders a PDF from the shared calculation without creating an order', async () => {
    const dependencies = buildService();

    const result = await dependencies.service.generatePdf(dto);

    expect(dependencies.calculationService.calculate).toHaveBeenCalledWith(dto);
    expect(
      dependencies.invoiceSettingService.getSettingReadOnly,
    ).toHaveBeenCalledTimes(1);
    expect(dependencies.template.renderHtml).toHaveBeenCalledWith(
      expect.objectContaining({
        document: expect.objectContaining({
          customerName: 'Jane Doe',
          subtotal: 20,
          discountAmount: 5,
          shippingFee: 4,
          vatAmount: 3.17,
          totalAmount: 19,
          items: [
            expect.objectContaining({
              name: 'Test Product',
              unitPrice: 10,
              quantity: 2,
              lineNote: 'Customer-visible line note',
            }),
          ],
        }),
        setting: expect.objectContaining({ brand_name: 'Test Store' }),
      }),
    );
    const context = dependencies.template.renderHtml.mock.calls[0][0];
    expect(context.document).not.toHaveProperty('id');
    expect(context.document).not.toHaveProperty('orderCode');
    expect(context.document).not.toHaveProperty('invoiceNumber');
    expect(result.buffer).toEqual(Buffer.from('%PDF-html'));
    expect(result.filename).toMatch(/^pro-forma-invoice-\d{8}T\d{6}Z\.pdf$/);
  });

  it('uses thermal format when receipt is selected in settings', async () => {
    const dependencies = buildService({ templateKey: 'receipt' });

    await dependencies.service.generatePdf(dto);

    expect(dependencies.template.renderHtml).toHaveBeenCalledWith(
      expect.objectContaining({ format: 'THERMAL_80' }),
    );
    expect(dependencies.pdfRenderer.createHtmlPdf).toHaveBeenCalledWith(
      '<h1>PRO FORMA INVOICE</h1>',
      'THERMAL_80',
    );
  });

  it('uses A4 when modern is selected in settings', async () => {
    const dependencies = buildService({ templateKey: 'modern' });

    await dependencies.service.generatePdf(dto);

    expect(dependencies.template.renderHtml).toHaveBeenCalledWith(
      expect.objectContaining({ format: 'A4' }),
    );
    expect(dependencies.pdfRenderer.createHtmlPdf).toHaveBeenCalledWith(
      '<h1>PRO FORMA INVOICE</h1>',
      'A4',
    );
  });

  it('falls back to the simple PDF renderer when HTML rendering fails', async () => {
    const dependencies = buildService({ htmlRenderingFails: true });

    await expect(dependencies.service.generatePdf(dto)).resolves.toEqual(
      expect.objectContaining({ buffer: Buffer.from('%PDF-simple') }),
    );
    expect(dependencies.template.renderTextLines).toHaveBeenCalledTimes(1);
    expect(dependencies.pdfRenderer.createSimplePdf).toHaveBeenCalledWith([
      'PRO FORMA INVOICE',
    ]);
  });

  it('does not read or initialize settings when calculation validation fails', async () => {
    const dependencies = buildService();
    dependencies.calculationService.calculate.mockRejectedValueOnce(
      new Error('Invalid draft'),
    );

    await expect(dependencies.service.generatePdf(dto)).rejects.toThrow(
      'Invalid draft',
    );
    expect(
      dependencies.invoiceSettingService.getSettingReadOnly,
    ).not.toHaveBeenCalled();
    expect(dependencies.pdfRenderer.createHtmlPdf).not.toHaveBeenCalled();
    expect(dependencies.pdfRenderer.createSimplePdf).not.toHaveBeenCalled();
  });
});
