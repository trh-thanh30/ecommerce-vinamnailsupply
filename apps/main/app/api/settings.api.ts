import { http, type StorefrontHomepageData, type StorefrontSetting } from '@repo/shared';

export const settingsApi = {
  getStorefrontSetting: async (): Promise<StorefrontSetting> => {
    const response = await http.get<{ data: StorefrontSetting }>('/settings/storefront');
    return response.data.data;
  },

  getStorefrontHomepage: async (): Promise<StorefrontHomepageData> => {
    const response = await http.get<{ data: StorefrontHomepageData }>('/storefront/homepage');
    return response.data.data;
  },
};
