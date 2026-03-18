import { http } from '@repo/shared';

export interface UkAreaSuggestion {
  postcode: string;
  admin_district: string;
  region: string;
  country: string;
}

export const commonApi = {
  getUkAreas: async (query: string): Promise<UkAreaSuggestion[]> => {
    const { data } = await http.get<{ data: UkAreaSuggestion[] }>('/common/uk-areas', {
      params: { query },
    });
    return data.data;
  },
};
