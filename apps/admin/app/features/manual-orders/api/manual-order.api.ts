import {
  http,
  type ManualOrderItem,
  type ManualOrder,
  type ManualOrderCustomerSuggestion,
  type ManualOrderProductSuggestion,
  type ManualOrderQueryParams,
  type ManualOrderStats,
  type PaginatedManualOrdersResponse,
} from '@repo/shared';

export interface ManualOrderPayload {
  customer_id: string;
  address_id?: string | null;
  customer_tier?: 'MEMBER' | 'WHOLESALE';
  invoice_number?: string;
  invoice_date?: string;
  receiver_name: string;
  email: string;
  receiver_phone: string;
  shipping_address: string;
  zip_code: string;
  address_line1: string;
  address_line2?: string | null;
  city: string;
  state?: string | null;
  country: string;
  postal_code: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  vat_enabled: boolean;
  vat_rate: number;
  vat_label: string;
  vat_amount: number;
  tax_mode: 'INCLUDED' | 'EXCLUDED';
  total_amount: number;
  note?: string | null;
  items: ManualOrderItem[];
}

export interface CreateOfflineCustomerPayload {
  email: string;
  full_name: string;
  phone: string;
  address: string;
  postcode: string;
  customer_tier?: 'MEMBER' | 'WHOLESALE';
}

interface OfflineCustomerResponse {
  id: string;
  username: string;
  email: string;
  phone?: string | null;
  customer_tier: 'MEMBER' | 'WHOLESALE';
  user?: {
    full_name?: string | null;
  } | null;
}

export const manualOrderKeys = {
  all: ['manual-orders'] as const,
  stats: () => [...manualOrderKeys.all, 'stats'] as const,
  lists: () => [...manualOrderKeys.all, 'list'] as const,
  list: (params?: ManualOrderQueryParams) => [...manualOrderKeys.lists(), params] as const,
  details: () => [...manualOrderKeys.all, 'detail'] as const,
  detail: (manualOrderCode: string) => [...manualOrderKeys.details(), manualOrderCode] as const,
  customerSuggestions: (query: string) =>
    [...manualOrderKeys.all, 'customer-suggestions', query] as const,
  productSuggestions: (query: string, customerId?: string) =>
    [...manualOrderKeys.all, 'product-suggestions', query, customerId] as const,
};

export const manualOrderApi = {
  getAll: async (params?: ManualOrderQueryParams): Promise<PaginatedManualOrdersResponse> => {
    const { data } = await http.get<PaginatedManualOrdersResponse>('/manual-orders', { params });
    return data;
  },

  getStats: async (): Promise<ManualOrderStats> => {
    const { data } = await http.get<{ data: ManualOrderStats }>('/manual-orders/stats');
    return data.data;
  },

  getByCode: async (manualOrderCode: string): Promise<ManualOrder> => {
    const { data } = await http.get<{ data: ManualOrder }>(`/manual-orders/${manualOrderCode}`);
    return data.data;
  },

  create: async (payload: ManualOrderPayload): Promise<ManualOrder> => {
    const { data } = await http.post<{ data: ManualOrder }>('/manual-orders', payload);
    return data.data;
  },

  update: async (manualOrderCode: string, payload: ManualOrderPayload): Promise<ManualOrder> => {
    const { data } = await http.patch<{ data: ManualOrder }>(
      `/manual-orders/${manualOrderCode}`,
      payload,
    );
    return data.data;
  },

  submit: async (manualOrderCode: string): Promise<ManualOrder> => {
    const { data } = await http.patch<{ data: ManualOrder }>(
      `/manual-orders/${manualOrderCode}/submit`,
    );
    return data.data;
  },

  void: async (manualOrderCode: string): Promise<ManualOrder> => {
    const { data } = await http.patch<{ data: ManualOrder }>(
      `/manual-orders/${manualOrderCode}/void`,
    );
    return data.data;
  },

  suggestCustomers: async (query: string): Promise<ManualOrderCustomerSuggestion[]> => {
    const { data } = await http.get<{ data: ManualOrderCustomerSuggestion[] }>(
      '/manual-orders/suggest/customers',
      { params: { q: query, limit: 8 } },
    );
    return data.data;
  },

  suggestProducts: async (
    query: string,
    customerId?: string,
  ): Promise<ManualOrderProductSuggestion[]> => {
    const { data } = await http.get<{ data: ManualOrderProductSuggestion[] }>(
      '/manual-orders/suggest/products',
      { params: { q: query, customer_id: customerId, limit: 8 } },
    );
    return data.data;
  },

  createOfflineCustomer: async (
    payload: CreateOfflineCustomerPayload,
  ): Promise<ManualOrderCustomerSuggestion> => {
    const { data } = await http.post<{ data: OfflineCustomerResponse }>(
      '/customer/offline',
      payload,
    );
    const customer = data.data;
    return {
      id: customer.id,
      name: customer.user?.full_name || customer.username,
      email: customer.email,
      phone: customer.phone,
      customer_tier: customer.customer_tier,
      is_offline: true,
      address_id: null,
      address: payload.address,
      postcode: payload.postcode,
      address_line1: payload.address,
      address_line2: null,
      city: '',
      state: null,
      country: 'United Kingdom',
      postal_code: payload.postcode,
    };
  },
};
