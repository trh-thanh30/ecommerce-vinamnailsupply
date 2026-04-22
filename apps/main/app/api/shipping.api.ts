import { http } from '@repo/shared';

export interface CalculateShippingDto {
  country?: string;
  area?: string;
  postalCode?: string;
  distance?: number;
  orderValue?: number;
}

export const shippingApi = {
  calculateFee: async (params: CalculateShippingDto) => {
    const response = await http.get('/shipping-fees/calc', { params });
    return response.data.data;
  },
};
