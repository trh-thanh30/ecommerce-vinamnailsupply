import { http, type VatSetting } from '@repo/shared';

export const vatSettingApi = {
  getDefault: async (): Promise<VatSetting> => {
    const response = await http.get<{ data: VatSetting }>('/vat-settings/default');
    return response.data.data;
  },
};
