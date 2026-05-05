import { http, type StorefrontSetting } from '@repo/shared';

export const settingsApi = {
  getStorefrontSetting: async (): Promise<StorefrontSetting> => {
    const response = await http.get<{ data: StorefrontSetting }>('/settings/storefront');
    return response.data.data;
  },
};
