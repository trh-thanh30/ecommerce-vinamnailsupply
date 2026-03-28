import { http } from '@repo/shared';

interface ApiResponse {
  data: UkArea[];
  message: string;
  status: string;
}
export interface UkArea {
  admin_district: string;
  country: string;
  postcode: string;
  region: string;
}

export const commonApi = {
  getUkAreas: async (query: string): Promise<ApiResponse> => {
    const response = await http.get('/common/uk-areas', {
      params: { query },
    });
    return response.data;
  },
};
