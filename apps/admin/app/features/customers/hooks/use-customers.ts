import { ApiError, type OrderQueryParams } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  customerApi,
  customerKeys,
  type ChangeCustomerPasswordPayload,
  type CreateCustomerPayload,
  type Customer,
  type CustomerQueryParams,
  type PaginatedCustomerOrdersResponse,
  type PaginatedCustomersResponse,
  type UpdateCustomerInfoPayload,
} from '../api/customer.api';

export function useCustomers(params?: CustomerQueryParams) {
  return useQuery<PaginatedCustomersResponse, ApiError>({
    queryKey: customerKeys.list(params),
    queryFn: () => customerApi.getAll(params),
  });
}

export function useCustomer(id: string) {
  return useQuery<Customer, ApiError>({
    queryKey: customerKeys.detail(id),
    queryFn: () => customerApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCustomerOrders(id: string, params?: OrderQueryParams, enabled: boolean = true) {
  return useQuery<PaginatedCustomerOrdersResponse, ApiError>({
    queryKey: customerKeys.ordersByCustomer(id, params),
    queryFn: () => customerApi.getOrders(id, params),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation<Customer, ApiError, CreateCustomerPayload>({
    mutationFn: (payload) => customerApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}

export function useUpdateCustomerInfo(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Customer, ApiError, UpdateCustomerInfoPayload>({
    mutationFn: (payload) => customerApi.updateInfo(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
      queryClient.setQueryData(customerKeys.detail(id), updated);
    },
  });
}

export function useChangeCustomerPassword(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Customer, ApiError, ChangeCustomerPasswordPayload>({
    mutationFn: (payload) => customerApi.changePassword(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
      queryClient.setQueryData(customerKeys.detail(id), updated);
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (id) => customerApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}
