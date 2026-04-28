import { http, type ApiResponse, type PaginationInfo } from '@repo/shared';
import { AddressFormData } from '../schema/address.schema';

export interface Address extends AddressFormData {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface AddressSearchResult {
  display_name: string;
  email: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface AddressListParams {
  q?: string;
  page?: number;
  limit?: number;
  sort_by?:
    | 'created_at'
    | 'updated_at'
    | 'first_name'
    | 'last_name'
    | 'city'
    | 'country'
    | 'is_default';
  sort?: 'asc' | 'desc';
  city?: string;
  state?: string;
  country?: string;
  is_default?: boolean;
}

export type AddressListResponse = ApiResponse<Address[]> & {
  pagination: PaginationInfo & {
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export const addressApi = {
  getAddresses: async (params?: AddressListParams): Promise<AddressListResponse> => {
    const response = await http.get<AddressListResponse>('/address', { params });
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

  searchAddress: async (query: string): Promise<ApiResponse<AddressSearchResult[]>> => {
    const response = await http.get<ApiResponse<AddressSearchResult[]>>(
      `/address/search?q=${query}`,
    );
    return response.data;
  },
};
