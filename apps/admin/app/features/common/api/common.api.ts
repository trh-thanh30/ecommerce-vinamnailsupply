import { http } from '@repo/shared';

export interface UkAreaSuggestion {
  postcode: string;
  admin_district: string;
  region: string;
  country: string;
}

export interface AddressSuggestion {
  display_name: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export const commonApi = {
  searchAddresses: async (query: string): Promise<AddressSuggestion[]> => {
    const { data } = await http.get<{ data: AddressSuggestion[] }>('/common/uk-address', {
      params: { q: query },
    });
    return data.data;
  },

  getUkAreas: async (query: string): Promise<UkAreaSuggestion[]> => {
    const addresses = await commonApi.searchAddresses(query);
    return addresses.map((address) => ({
      postcode: address.postal_code,
      admin_district: address.city || address.display_name,
      region: address.state,
      country: address.country,
    }));
  },
};
