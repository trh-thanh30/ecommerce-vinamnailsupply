import {
  http,
  type InvoiceSetting,
  type StorefrontSetting,
  type UpdateInvoiceSettingPayload,
  type UpdateStorefrontSettingPayload,
} from '@repo/shared';

export const settingsKeys = {
  all: ['settings'] as const,
  invoice: () => [...settingsKeys.all, 'invoice'] as const,
  storefront: () => [...settingsKeys.all, 'storefront'] as const,
  invoicePreview: (payload: UpdateInvoiceSettingPayload) =>
    [...settingsKeys.invoice(), 'preview', payload] as const,
};

export const settingsApi = {
  getStorefrontSetting: async (): Promise<StorefrontSetting> => {
    const { data } = await http.get<{ data: StorefrontSetting }>('/settings/storefront');
    return data.data;
  },

  updateStorefrontSetting: async (
    payload: UpdateStorefrontSettingPayload,
  ): Promise<StorefrontSetting> => {
    const { data } = await http.put<{ data: StorefrontSetting }>('/settings/storefront', payload);
    return data.data;
  },

  getInvoiceSetting: async (): Promise<InvoiceSetting> => {
    const { data } = await http.get<{ data: InvoiceSetting }>('/settings/invoice');
    return data.data;
  },

  updateInvoiceSetting: async (payload: UpdateInvoiceSettingPayload): Promise<InvoiceSetting> => {
    const { data } = await http.put<{ data: InvoiceSetting }>('/settings/invoice', payload);
    return data.data;
  },

  previewInvoiceSetting: async (payload: UpdateInvoiceSettingPayload): Promise<string> => {
    const { data } = await http.post<{ data: { html: string } }>(
      '/settings/invoice/preview',
      payload,
    );
    return data.data.html;
  },
};
