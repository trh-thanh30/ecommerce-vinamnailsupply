import { DEFAULT_INVOICE_SETTING } from './invoice-setting.service';
import { InvoiceSettingService } from './invoice-setting.service';

describe('InvoiceSettingService.getSettingReadOnly', () => {
  function buildService(setting: unknown) {
    const invoiceSetting = {
      findUnique: jest.fn().mockResolvedValue(setting),
      upsert: jest.fn(),
    };
    const service = new InvoiceSettingService(
      { invoiceSetting } as never,
      {} as never,
    );

    return { service, invoiceSetting };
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
});
