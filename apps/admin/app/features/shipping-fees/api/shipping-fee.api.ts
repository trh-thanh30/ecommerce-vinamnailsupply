import {
  http,
  type ShippingFee,
  type ShippingFeeQueryParams,
  type CreateShippingFeePayload,
  type UpdateShippingFeePayload,
} from '@repo/shared';

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const shippingFeeKeys = {
  all: ['shipping-fees'] as const,
  lists: () => [...shippingFeeKeys.all, 'list'] as const,
  list: (params?: ShippingFeeQueryParams) => [...shippingFeeKeys.lists(), params] as const,
  details: () => [...shippingFeeKeys.all, 'detail'] as const,
  detail: (id: string) => [...shippingFeeKeys.details(), id] as const,
};

// ─── API ──────────────────────────────────────────────────────────────────────

export const shippingFeeApi = {
  /**
   * Get all shipping fee configurations
   */
  getAll: async (params?: ShippingFeeQueryParams): Promise<ShippingFee[]> => {
    const { data } = await http.get<{ data: ShippingFee[] }>('/shipping-fees', { params });
    return data.data;
  },

  /**
   * Get shipping fee by ID
   */
  getById: async (id: string): Promise<ShippingFee> => {
    const { data } = await http.get<{ data: ShippingFee }>(`/shipping-fees/${id}`);
    return data.data;
  },

  /**
   * Create shipping fee configuration
   */
  create: async (payload: CreateShippingFeePayload): Promise<ShippingFee> => {
    const { data } = await http.post<{ data: ShippingFee }>('/shipping-fees', payload);
    return data.data;
  },

  /**
   * Update shipping fee configuration
   */
  update: async (id: string, payload: UpdateShippingFeePayload): Promise<ShippingFee> => {
    const { data } = await http.put<{ data: ShippingFee }>(`/shipping-fees/${id}`, payload);
    return data.data;
  },

  /**
   * Remove shipping fee configuration
   */
  remove: async (id: string): Promise<void> => {
    await http.delete(`/shipping-fees/${id}`);
  },

  /**
   * Calculate shipping fee
   */
  calculate: async (params: {
    country?: string;
    area?: string;
    distance?: number;
    orderValue?: number;
  }): Promise<number> => {
    const { data } = await http.get<{ data: number }>('/shipping-fees/calc', { params });
    return data.data;
  },
};
