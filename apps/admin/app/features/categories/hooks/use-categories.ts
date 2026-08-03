import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { productKeys } from '../../products/api/product.api';
import {
  type Category,
  type CategoryQueryParams,
  type CategoryStats,
  type CategoryTree,
  type CreateCategoryPayload,
  type PaginatedCategoriesResponse,
  type UpdateCategoryPayload,
  categoryApi,
  categoryKeys,
} from '../api/category.api';

/**
 * Fetch flat list of categories
 */
export function useCategories(params?: CategoryQueryParams) {
  return useQuery<PaginatedCategoriesResponse, ApiError>({
    queryKey: categoryKeys.list(params),
    queryFn: () => categoryApi.getAll(params),
  });
}

/**
 * Fetch category stats (total, active, inactive) from all DB records
 */
export function useCategoryStats() {
  return useQuery<CategoryStats, ApiError>({
    queryKey: categoryKeys.stats(),
    queryFn: () => categoryApi.getStats(),
  });
}

/**
 * Fetch categories in tree structure
 */
export function useCategoryTree() {
  return useQuery<CategoryTree[], ApiError>({
    queryKey: categoryKeys.trees(),
    queryFn: () => categoryApi.getTree(),
  });
}

/**
 * Fetch category by ID
 */
export function useCategory(id: string) {
  return useQuery<Category, ApiError>({
    queryKey: categoryKeys.detail(id),
    queryFn: () => categoryApi.getById(id),
    enabled: Boolean(id),
  });
}

/**
 * Create category mutation
 */
export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation<Category, ApiError, CreateCategoryPayload>({
    mutationFn: (payload) => categoryApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
}

/**
 * Update category mutation
 */
export function useUpdateCategory(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Category, ApiError, UpdateCategoryPayload>({
    mutationFn: (payload) => categoryApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      queryClient.setQueryData(categoryKeys.detail(updated.id), updated);
    },
  });
}

/**
 * Remove category mutation
 */
export function useDeleteCategory() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (id) => categoryApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    },
  });
}

/**
 * Reorder categories mutation
 */
export function useReorderCategories() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, { id: string; sort_order: number }[]>({
    mutationFn: (orders) => categoryApi.reorder(orders),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
}
