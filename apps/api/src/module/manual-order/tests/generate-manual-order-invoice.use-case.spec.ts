import { manual_order_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { GenerateManualOrderInvoiceUseCase } from '../use-cases/generate-manual-order-invoice.use-case';
import { buildManualOrder } from './manual-order-test-helpers';

function buildUseCase(overrides: Record<string, unknown> = {}) {
  const repository = {
    findByCodeForInvoice: jest.fn().mockResolvedValue(buildManualOrder()),
    ...((overrides.repository as Record<string, unknown>) ?? {}),
  };
  const settingService = {
    getSetting: jest.fn().mockResolvedValue({ template_key: 'default' }),
    ...((overrides.settingService as Record<string, unknown>) ?? {}),
  };
  const template = {
    renderHtml: jest.fn().mockReturnValue('<html></html>'),
    renderTextLines: jest.fn().mockReturnValue(['invoice']),
    ...((overrides.template as Record<string, unknown>) ?? {}),
  };
  const registry = {
    get: jest.fn().mockReturnValue(template),
    ...((overrides.registry as Record<string, unknown>) ?? {}),
  };
  const renderer = {
    createHtmlPdf: jest.fn().mockResolvedValue(Buffer.from('html')),
    createSimplePdf: jest.fn().mockReturnValue(Buffer.from('simple')),
    ...((overrides.renderer as Record<string, unknown>) ?? {}),
  };
  const useCase = new GenerateManualOrderInvoiceUseCase(
    repository as any,
    settingService as any,
    registry as any,
    renderer as any,
    { defaultTemplate: 'default' } as any,
  );

  return { useCase, repository, settingService, registry, renderer, template };
}

describe('GenerateManualOrderInvoiceUseCase', () => {
  it('renders a manual invoice PDF with payment block hidden', async () => {
    const { useCase, registry, renderer, template } = buildUseCase();

    const result = await useCase.execute('MO000001');

    expect(registry.get).toHaveBeenCalledWith('default');
    expect(template.renderHtml).toHaveBeenCalledWith(
      expect.objectContaining({
        hidePaymentBlock: true,
        order: expect.objectContaining({
          order_code: 'INV000001',
          payments: [],
        }),
      }),
    );
    expect(renderer.createHtmlPdf).toHaveBeenCalledWith('<html></html>');
    expect(result.filename).toBe('invoice-INV000001.pdf');
    expect(result.buffer.toString()).toBe('html');
  });

  it('falls back to simple PDF when HTML rendering fails', async () => {
    const { useCase, renderer, template } = buildUseCase({
      renderer: {
        createHtmlPdf: jest.fn().mockRejectedValue(new Error('chromium')),
        createSimplePdf: jest.fn().mockReturnValue(Buffer.from('simple')),
      },
    });

    const result = await useCase.execute('MO000001');

    expect(template.renderTextLines).toHaveBeenCalled();
    expect(renderer.createSimplePdf).toHaveBeenCalledWith(['invoice']);
    expect(result.buffer.toString()).toBe('simple');
  });

  it('throws for missing or void manual orders', async () => {
    await expect(
      buildUseCase({
        repository: { findByCodeForInvoice: jest.fn().mockResolvedValue(null) },
      }).useCase.execute('MO404'),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      buildUseCase({
        repository: {
          findByCodeForInvoice: jest
            .fn()
            .mockResolvedValue(
              buildManualOrder({ status: manual_order_status.VOID }),
            ),
        },
      }).useCase.execute('MO000001'),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
