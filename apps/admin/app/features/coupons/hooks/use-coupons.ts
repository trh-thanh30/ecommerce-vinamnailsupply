import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type Coupon,
  type CouponQueryParams,
  type CreateCouponPayload,
  type PaginatedCouponsResponse,
  type UpdateCouponPayload,
  couponApi,
  couponKeys,
} from '../api/coupon.api';

/**
 * Fetch paginated list of coupons
 */
export function useCoupons(params?: CouponQueryParams) {
  return useQuery<PaginatedCouponsResponse, ApiError>({
    queryKey: couponKeys.list(params),
    queryFn: () => couponApi.getAll(params),
  });
}

/**
 * Fetch coupon by ID
 */
export function useCoupon(id: string) {
  return useQuery<Coupon, ApiError>({
    queryKey: couponKeys.detail(id),
    queryFn: () => couponApi.getById(id),
    enabled: Boolean(id),
  });
}

/**
 * Create coupon mutation
 */
export function useCreateCoupon() {
  const queryClient = useQueryClient();

  return useMutation<Coupon, ApiError, CreateCouponPayload>({
    mutationFn: (payload) => couponApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: couponKeys.all });
    },
  });
}

/**
 * Update coupon mutation
 */
export function useUpdateCoupon(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Coupon, ApiError, UpdateCouponPayload>({
    mutationFn: (payload) => couponApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: couponKeys.all });
      queryClient.setQueryData(couponKeys.detail(updated.id), updated);
    },
  });
}

/**
 * Remove coupon mutation
 */
export function useDeleteCoupon() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (id) => couponApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: couponKeys.all });
    },
  });
}
