import { http, type ApiResponse } from '@repo/shared';
import { AddressFormData } from '../schema/address.schema';

export interface Address extends AddressFormData {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export const addressApi = {
  getAddresses: async (): Promise<ApiResponse<Address[]>> => {
    const response = await http.get<ApiResponse<Address[]>>('/address');
    return response.data;
  },

  getAddress: async (id: string): Promise<ApiResponse<Address>> => {
    const response = await http.get<ApiResponse<Address>>(`/address/${id}`);
    return response.data;
  },

  createAddress: async (data: AddressFormData): Promise<ApiResponse<Address>> => {
    const response = await http.post<ApiResponse<Address>>('/address', data);
    return response.data;
  },

  updateAddress: async (
    id: string,
    data: Partial<AddressFormData>,
  ): Promise<ApiResponse<Address>> => {
    const response = await http.patch<ApiResponse<Address>>(`/address/${id}`, data);
    return response.data;
  },

  deleteAddress: async (id: string): Promise<void> => {
    await http.delete(`/address/${id}`);
  },
};
