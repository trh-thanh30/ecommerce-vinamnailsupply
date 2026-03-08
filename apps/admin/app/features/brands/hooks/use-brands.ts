import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type Brand,
  type BrandQueryParams,
  type BrandStats,
  type CreateBrandPayload,
  type PaginatedBrandsResponse,
  type UpdateBrandPayload,
  brandApi,
  brandKeys,
} from '../api/brand.api';

export function useBrands(params?: BrandQueryParams) {
  return useQuery<PaginatedBrandsResponse, ApiError>({
    queryKey: brandKeys.list(params),
    queryFn: () => brandApi.getAll(params),
  });
}

export function useBrandStats() {
  return useQuery<BrandStats, ApiError>({
    queryKey: brandKeys.stats(),
    queryFn: () => brandApi.getStats(),
  });
}

export function useBrand(id: string) {
  return useQuery<Brand, ApiError>({
    queryKey: brandKeys.detail(id),
    queryFn: () => brandApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateBrand() {
  const queryClient = useQueryClient();

  return useMutation<Brand, ApiError, CreateBrandPayload>({
    mutationFn: (payload) => brandApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: brandKeys.lists() });
    },
  });
}

export function useUpdateBrand(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Brand, ApiError, UpdateBrandPayload>({
    mutationFn: (payload) => brandApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: brandKeys.lists() });
      queryClient.setQueryData(brandKeys.detail(updated.id), updated);
    },
  });
}

export function useDeleteBrand() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (id) => brandApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: brandKeys.lists() });
    },
  });
}
