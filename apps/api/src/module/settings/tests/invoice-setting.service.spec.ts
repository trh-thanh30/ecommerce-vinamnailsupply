import { DEFAULT_INVOICE_SETTING } from '../services/invoice-setting.service';
import { InvoiceSettingService } from '../services/invoice-setting.service';

describe('InvoiceSettingService', () => {
  function buildService(setting: unknown) {
    const invoiceSetting = {
      findUnique: jest.fn().mockResolvedValue(setting),
      upsert: jest.fn(),
    };
    const template = { renderHtml: jest.fn().mockReturnValue('<invoice />') };
    const invoiceTemplateRegistry = {
      get: jest.fn().mockReturnValue(template),
    };
    const service = new InvoiceSettingService(
      { invoiceSetting } as never,
      invoiceTemplateRegistry as never,
    );

    return { service, invoiceSetting, invoiceTemplateRegistry, template };
  }

  it('returns persisted settings without writing to the database', async () => {
    const persistedSetting = {
      ...DEFAULT_INVOICE_SETTING,
      brand_name: 'Persisted Store',
    };
    const { service, invoiceSetting } = buildService(persistedSetting);

    await expect(service.getSettingReadOnly()).resolves.toEqual(
      persistedSetting,
    );
    expect(invoiceSetting.findUnique).toHaveBeenCalledWith({
      where: { id: 'default' },
    });
    expect(invoiceSetting.upsert).not.toHaveBeenCalled();
  });

  it('returns in-memory defaults without inserting a settings row', async () => {
    const { service, invoiceSetting } = buildService(null);

    await expect(service.getSettingReadOnly()).resolves.toEqual(
      DEFAULT_INVOICE_SETTING,
    );
    expect(invoiceSetting.upsert).not.toHaveBeenCalled();
  });

  it('previews receipt settings in thermal format', () => {
    const { service, template } = buildService(null);

    service.previewSetting({ template_key: 'receipt' });

    expect(template.renderHtml).toHaveBeenCalledWith(
      expect.objectContaining({ format: 'THERMAL_80' }),
    );
  });

  it('previews modern settings in A4 format', () => {
    const { service, template } = buildService(null);

    service.previewSetting({ template_key: 'modern' });

    expect(template.renderHtml).toHaveBeenCalledWith(
      expect.objectContaining({ format: 'A4' }),
    );
  });
});
