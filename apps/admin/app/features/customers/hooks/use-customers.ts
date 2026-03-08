import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  customerApi,
  customerKeys,
  type CreateCustomerPayload,
  type Customer,
  type CustomerQueryParams,
  type PaginatedCustomersResponse,
  type UpdateCustomerPayload,
} from '../api/customer.api';

// ─── Query Hooks ──────────────────────────────────────────────────────────────

/**
 * Fetch paginated customer list
 */
export function useCustomers(params?: CustomerQueryParams) {
  return useQuery<PaginatedCustomersResponse, ApiError>({
    queryKey: customerKeys.list(params),
    queryFn: () => customerApi.getAll(params),
  });
}

/**
 * Fetch a single customer by ID
 */
export function useCustomer(id: string) {
  return useQuery<Customer, ApiError>({
    queryKey: customerKeys.detail(id),
    queryFn: () => customerApi.getById(id),
    enabled: Boolean(id),
  });
}

// ─── Mutation Hooks ───────────────────────────────────────────────────────────

/**
 * Create a new customer
 */
export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation<Customer, ApiError, CreateCustomerPayload>({
    mutationFn: (payload) => customerApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}

/**
 * Update an existing customer
 */
export function useUpdateCustomer(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Customer, ApiError, UpdateCustomerPayload>({
    mutationFn: (payload) => customerApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
      queryClient.setQueryData(customerKeys.detail(id), updated);
    },
  });
}

/**
 * Delete a customer
 */
export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (id) => customerApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}
