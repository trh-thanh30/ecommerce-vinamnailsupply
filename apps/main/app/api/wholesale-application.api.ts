import { http, type ApiResponse } from '@repo/shared';

export interface CreateWholesaleApplicationPayload {
  full_name: string;
  email: string;
  phone: string;
  postcode: string;
  address: string;
  business_name: string;
  message?: string;
}

export interface WholesaleApplication {
  id: string;
  customer_id?: string | null;
  full_name: string;
  email: string;
  phone: string;
  postcode: string;
  address: string;
  business_name: string;
  message?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
  updated_at: string;
}

export const wholesaleApplicationApi = {
  create: async (payload: CreateWholesaleApplicationPayload) => {
    const response = await http.post<ApiResponse<WholesaleApplication>>(
      '/wholesale-applications',
      payload,
    );
    return response.data.data;
  },
};
