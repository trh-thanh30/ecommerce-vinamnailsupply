import type { ConfigType } from '@nestjs/config';
import { invoiceConfig } from 'app/config';
import { InvoicePdfRendererService } from '../invoice-pdf-renderer.service';

describe('InvoicePdfRendererService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('delegates PDF rendering to the configured internal renderer', async () => {
    const pdf = Buffer.from('%PDF-test');
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(pdf, {
        status: 200,
        headers: { 'content-type': 'application/pdf' },
      }),
    );
    const service = new InvoicePdfRendererService({
      publicApiUrl: 'http://api.test/api/v1',
      tokenSecret: 'secret',
      rendererUrl: 'http://pdf-renderer:3001',
      chromiumExecutablePath: undefined,
      defaultTemplate: 'default',
    } as ConfigType<typeof invoiceConfig>);

    await expect(service.createHtmlPdf('<h1>Invoice</h1>')).resolves.toEqual(
      pdf,
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://pdf-renderer:3001/render',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ html: '<h1>Invoice</h1>', format: 'A4' }),
      }),
    );
  });

  it('forwards the thermal format to the configured renderer', async () => {
    const pdf = Buffer.from('%PDF-thermal-test');
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(pdf, {
        status: 200,
        headers: { 'content-type': 'application/pdf' },
      }),
    );
    const service = new InvoicePdfRendererService({
      publicApiUrl: 'http://api.test/api/v1',
      tokenSecret: 'secret',
      rendererUrl: 'http://pdf-renderer:3001',
      chromiumExecutablePath: undefined,
      defaultTemplate: 'default',
    } as ConfigType<typeof invoiceConfig>);

    await expect(
      service.createHtmlPdf('<h1>Receipt</h1>', 'THERMAL_80'),
    ).resolves.toEqual(pdf);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://pdf-renderer:3001/render',
      expect.objectContaining({
        body: JSON.stringify({
          html: '<h1>Receipt</h1>',
          format: 'THERMAL_80',
        }),
      }),
    );
  });

  it('propagates renderer errors without falling back to local Chromium', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('render failed', { status: 500 }));
    const service = new InvoicePdfRendererService({
      publicApiUrl: 'http://api.test/api/v1',
      tokenSecret: 'secret',
      rendererUrl: 'http://pdf-renderer:3001',
      chromiumExecutablePath: undefined,
      defaultTemplate: 'default',
    } as ConfigType<typeof invoiceConfig>);

    await expect(service.createHtmlPdf('<h1>Invoice</h1>')).rejects.toThrow(
      'PDF renderer failed with status 500',
    );
  });
});
