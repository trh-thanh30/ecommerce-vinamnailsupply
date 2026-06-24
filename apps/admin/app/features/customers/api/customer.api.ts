import { http } from '@repo/shared';
import { type CustomerTier, type Order, type OrderQueryParams } from '@repo/shared';

export interface Customer {
  id: string;
  user_id: string | null;
  email: string;
  username: string;
  phone: string;
  loyalty_enabled: boolean;
  loyalty_points_balance: number;
  customer_tier: CustomerTier;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    email: string;
    username: string;
    phone: string;
    full_name: string;
    avatar_url?: string | null;
    is_verified: boolean;
  } | null;
  addresses?: CustomerAddress[];
}

export interface CustomerAddress {
  id: string;
  customer_id: string;
  email?: string | null;
  company?: string | null;
  receiver_name?: string | null;
  first_name: string;
  last_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state?: string | null;
  postal_code: string;
  country: string;
  note?: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  customer_role?: CustomerTier;
  customer_tier?: CustomerTier;
  sort_by?: string;
  sort?: 'asc' | 'desc';
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext?: boolean;
  hasPrev?: boolean;
}

export interface PaginatedCustomersResponse {
  success: boolean;
  data: Customer[];
  pagination: PaginationMeta;
  meta?: {
    timestamp: string;
    version: string;
  };
}

export interface PaginatedCustomerOrdersResponse {
  success: boolean;
  data: Order[];
  pagination: PaginationMeta;
  meta?: {
    timestamp: string;
    version: string;
  };
}

export interface CreateCustomerPayload {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  full_name: string;
  phone: string;
  avatar_url?: string;
  customer_tier?: CustomerTier;
  loyalty_enabled?: boolean;
}

export interface UpdateCustomerInfoPayload {
  email?: string;
  username?: string;
  full_name?: string;
  phone?: string;
  avatar_url?: string;
  customer_tier?: CustomerTier;
  loyalty_enabled?: boolean;
}

export interface UpdateCustomerLoyaltyPayload {
  loyalty_enabled: boolean;
  all?: boolean;
  customer_ids?: string[];
}

export interface ChangeCustomerPasswordPayload {
  password: string;
  confirmPassword: string;
}

export interface CreateOfflineCustomerPayload {
  email?: string;
  full_name: string;
  phone?: string;
  address?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  country?: string;
  postcode?: string;
  shipping_address?: string;
  customer_tier?: CustomerTier;
}

export const customerKeys = {
  all: ['customers'] as const,
  lists: () => [...customerKeys.all, 'list'] as const,
  list: (params?: CustomerQueryParams) => [...customerKeys.lists(), params] as const,
  details: () => [...customerKeys.all, 'detail'] as const,
  detail: (id: string) => [...customerKeys.details(), id] as const,
  orders: () => [...customerKeys.all, 'orders'] as const,
  ordersByCustomer: (id: string, params?: OrderQueryParams) =>
    [...customerKeys.orders(), id, params] as const,
  loyaltyEligible: () => [...customerKeys.all, 'loyalty-eligible'] as const,
};

export const customerApi = {
  getAll: async (params?: CustomerQueryParams): Promise<PaginatedCustomersResponse> => {
    const { data } = await http.get<PaginatedCustomersResponse>('/customer', { params });
    return data;
  },

  getById: async (id: string): Promise<Customer> => {
    const { data } = await http.get<{ data: Customer }>(`/customer/${id}`);
    return data.data;
  },

  getLoyaltyEligible: async (): Promise<Customer[]> => {
    const { data } = await http.get<{ data: Customer[] }>('/customer/loyalty/eligible');
    return data.data;
  },

  create: async (payload: CreateCustomerPayload): Promise<Customer> => {
    const { data } = await http.post<{ data: Customer }>('/customer', payload);
    return data.data;
  },

  createOffline: async (payload: CreateOfflineCustomerPayload): Promise<Customer> => {
    const { data } = await http.post<{ data: Customer }>('/customer/offline', payload);
    return data.data;
  },

  updateInfo: async (id: string, payload: UpdateCustomerInfoPayload): Promise<Customer> => {
    const { data } = await http.patch<{ data: Customer }>(`/customer/${id}`, payload);
    return data.data;
  },

  changePassword: async (id: string, payload: ChangeCustomerPasswordPayload): Promise<Customer> => {
    const { data } = await http.patch<{ data: Customer }>(`/customer/${id}/password`, payload);
    return data.data;
  },

  updateLoyaltyEnabled: async (payload: UpdateCustomerLoyaltyPayload): Promise<Customer[]> => {
    const { data } = await http.patch<{ data: Customer[] }>('/customer/loyalty/enabled', payload);
    return data.data;
  },

  getOrders: async (
    id: string,
    params?: OrderQueryParams,
  ): Promise<PaginatedCustomerOrdersResponse> => {
    const { data } = await http.get<PaginatedCustomerOrdersResponse>(`/customer/${id}/orders`, {
      params,
    });
    return data;
  },

  remove: async (id: string): Promise<void> => {
    await http.delete(`/customer/${id}`);
  },
};
