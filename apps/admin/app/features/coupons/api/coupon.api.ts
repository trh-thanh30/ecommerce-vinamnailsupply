import {
  http,
  type Coupon,
  type CouponQueryParams,
  type CreateCouponPayload,
  type PaginatedCouponsResponse,
  type UpdateCouponPayload,
} from '@repo/shared';

export type {
  Coupon,
  CouponQueryParams,
  CreateCouponPayload,
  PaginatedCouponsResponse,
  UpdateCouponPayload,
};

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const couponKeys = {
  all: ['coupons'] as const,
  lists: () => [...couponKeys.all, 'list'] as const,
  list: (params?: CouponQueryParams) => [...couponKeys.lists(), params] as const,
  details: () => [...couponKeys.all, 'detail'] as const,
  detail: (id: string) => [...couponKeys.details(), id] as const,
};

// ─── API ──────────────────────────────────────────────────────────────────────

export const couponApi = {
  /**
   * Get paginated list of coupons
   */
  getAll: async (params?: CouponQueryParams): Promise<PaginatedCouponsResponse> => {
    const { data } = await http.get<PaginatedCouponsResponse>('/coupons', { params });
    return data;
  },

  /**
   * Get coupon by ID
   */
  getById: async (id: string): Promise<Coupon> => {
    const { data } = await http.get<{ data: Coupon }>(`/coupons/${id}`);
    return data.data;
  },

  /**
   * Create coupon
   */
  create: async (payload: CreateCouponPayload): Promise<Coupon> => {
    const { data } = await http.post<{ data: Coupon }>('/coupons', payload);
    return data.data;
  },

  /**
   * Update coupon
   */
  update: async (id: string, payload: UpdateCouponPayload): Promise<Coupon> => {
    const { data } = await http.patch<{ data: Coupon }>(`/coupons/${id}`, payload);
    return data.data;
  },

  /**
   * Remove coupon
   */
  remove: async (id: string): Promise<void> => {
    await http.delete(`/coupons/${id}`);
  },
};
