import { ApiError, type ManualOrder, type ManualOrderQueryParams } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  manualOrderApi,
  manualOrderKeys,
  type CreateOfflineCustomerPayload,
  type ManualOrderPayload,
} from '../api/manual-order.api';

export function useManualOrders(params?: ManualOrderQueryParams) {
  return useQuery({
    queryKey: manualOrderKeys.list(params),
    queryFn: () => manualOrderApi.getAll(params),
  });
}

export function useManualOrderStats() {
  return useQuery({
    queryKey: manualOrderKeys.stats(),
    queryFn: manualOrderApi.getStats,
  });
}

export function useManualOrder(code?: string) {
  return useQuery<ManualOrder, ApiError>({
    queryKey: manualOrderKeys.detail(code || ''),
    queryFn: () => manualOrderApi.getByCode(code || ''),
    enabled: Boolean(code),
  });
}

export function useManualOrderCustomerSuggestions(query: string) {
  const normalizedQuery = query.trim();

  return useQuery({
    queryKey: manualOrderKeys.customerSuggestions(normalizedQuery),
    queryFn: () => manualOrderApi.suggestCustomers(normalizedQuery),
    enabled: normalizedQuery.length >= 1,
    staleTime: 30 * 1000,
  });
}

export function useManualOrderProductSuggestions(query: string, customerId?: string) {
  const normalizedQuery = query.trim();

  return useQuery({
    queryKey: manualOrderKeys.productSuggestions(normalizedQuery, customerId),
    queryFn: () => manualOrderApi.suggestProducts(normalizedQuery, customerId),
    enabled: normalizedQuery.length >= 1,
    staleTime: 30 * 1000,
  });
}

export function useCreateManualOrder() {
  const queryClient = useQueryClient();

  return useMutation<ManualOrder, ApiError, ManualOrderPayload>({
    mutationFn: manualOrderApi.create,
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.stats() });
      queryClient.setQueryData(manualOrderKeys.detail(order.manual_order_code), order);
    },
  });
}

export function useUpdateManualOrder(code: string) {
  const queryClient = useQueryClient();

  return useMutation<ManualOrder, ApiError, ManualOrderPayload>({
    mutationFn: (payload) => manualOrderApi.update(code, payload),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.stats() });
      queryClient.setQueryData(manualOrderKeys.detail(order.manual_order_code), order);
    },
  });
}

export function useSubmitManualOrder() {
  const queryClient = useQueryClient();

  return useMutation<ManualOrder, ApiError, string>({
    mutationFn: manualOrderApi.submit,
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.stats() });
      queryClient.setQueryData(manualOrderKeys.detail(order.manual_order_code), order);
    },
  });
}

export function useVoidManualOrder() {
  const queryClient = useQueryClient();

  return useMutation<ManualOrder, ApiError, string>({
    mutationFn: manualOrderApi.void,
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.stats() });
      queryClient.setQueryData(manualOrderKeys.detail(order.manual_order_code), order);
    },
  });
}

export function useCreateOfflineCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateOfflineCustomerPayload) =>
      manualOrderApi.createOfflineCustomer(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: manualOrderKeys.all });
    },
  });
}
