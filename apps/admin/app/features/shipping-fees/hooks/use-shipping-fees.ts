import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { shippingFeeApi, shippingFeeKeys } from '../api/shipping-fee.api';
import {
  type CreateShippingFeePayload,
  type UpdateShippingFeePayload,
  type ShippingFeeQueryParams,
} from '@repo/shared';

export function useShippingFees(params?: ShippingFeeQueryParams) {
  return useQuery({
    queryKey: shippingFeeKeys.list(params),
    queryFn: () => shippingFeeApi.getAll(params),
  });
}

export function useShippingFee(id: string) {
  return useQuery({
    queryKey: shippingFeeKeys.detail(id),
    queryFn: () => shippingFeeApi.getById(id),
    enabled: !!id,
  });
}

export function useCreateShippingFee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateShippingFeePayload) => shippingFeeApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingFeeKeys.lists() });
    },
  });
}

export function useUpdateShippingFee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateShippingFeePayload }) =>
      shippingFeeApi.update(id, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: shippingFeeKeys.lists() });
      queryClient.invalidateQueries({ queryKey: shippingFeeKeys.detail(data.id) });
    },
  });
}

export function useDeleteShippingFee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => shippingFeeApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingFeeKeys.lists() });
    },
  });
}
