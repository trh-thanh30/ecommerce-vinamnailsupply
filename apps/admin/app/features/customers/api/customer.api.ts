import { http } from '@repo/shared';

export interface Customer {
  id: string;
  user_id: string;
  email: string;
  username: string;
  phone: string;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    email: string;
    username: string;
    phone: string;
    full_name: string;
    avatar_url?: string;
  };
}

export interface CustomerQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  sort_by?: string;
  sort?: 'asc' | 'desc';
}

export interface PaginatedCustomersResponse {
  data: Customer[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateCustomerPayload {
  email: string;
  username: string;
  password?: string;
  full_name: string;
  phone: string;
  avatar_url?: string;
}

export type UpdateCustomerPayload = Partial<CreateCustomerPayload>;

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const customerKeys = {
  all: ['customers'] as const,
  lists: () => [...customerKeys.all, 'list'] as const,
  list: (params?: CustomerQueryParams) => [...customerKeys.lists(), params] as const,
  details: () => [...customerKeys.all, 'detail'] as const,
  detail: (id: string) => [...customerKeys.details(), id] as const,
};

// ─── API ──────────────────────────────────────────────────────────────────────

export const customerApi = {
  /**
   * Get paginated list of customers
   */
  getAll: async (params?: CustomerQueryParams): Promise<PaginatedCustomersResponse> => {
    // Note: The backend findAll currently doesn't seem to support pagination in customer.service.ts
    // but the pattern usually expects it. I'll check the service again.
    // Actually, looking at customer.service.ts, it just does findMany().
    // I will assume for now it might return just an array or we might need to wrap it.
    const { data } = await http.get<Customer[] | PaginatedCustomersResponse>('/customer', {
      params,
    });

    if (Array.isArray(data)) {
      return {
        data,
        pagination: {
          total: data.length,
          page: 1,
          limit: data.length,
          totalPages: 1,
        },
      };
    }
    return data;
  },

  /**
   * Get a single customer by ID
   */
  getById: async (id: string): Promise<Customer> => {
    const { data } = await http.get<{ data: Customer }>(`/customer/${id}`);
    return data.data;
  },

  /**
   * Create a new customer
   */
  create: async (payload: CreateCustomerPayload): Promise<Customer> => {
    const { data } = await http.post<{ data: Customer }>('/customer', payload);
    return data.data;
  },

  /**
   * Update an existing customer
   */
  update: async (id: string, payload: UpdateCustomerPayload): Promise<Customer> => {
    const { data } = await http.patch<{ data: Customer }>(`/customer/${id}`, payload);
    return data.data;
  },

  /**
   * Remove a customer
   */
  remove: async (id: string): Promise<void> => {
    await http.delete(`/customer/${id}`);
  },
};
