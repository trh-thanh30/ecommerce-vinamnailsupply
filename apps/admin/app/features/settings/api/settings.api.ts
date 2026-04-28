import { http, type InvoiceSetting, type UpdateInvoiceSettingPayload } from '@repo/shared';

export const settingsKeys = {
  all: ['settings'] as const,
  invoice: () => [...settingsKeys.all, 'invoice'] as const,
  invoicePreview: (payload: UpdateInvoiceSettingPayload) =>
    [...settingsKeys.invoice(), 'preview', payload] as const,
};

export const settingsApi = {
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
