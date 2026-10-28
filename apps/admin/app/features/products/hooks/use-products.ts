import { ApiError } from '@repo/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryKeys } from '../../inventory/api/inventory.api';
import {
  type CreateProductFormPayload,
  type GlobalProductStats,
  type PaginatedProductsResponse,
  type Product,
  type ProductQueryParams,
  type ProductStats,
  type UpdateProductFormPayload,
  productApi,
  productKeys,
} from '../api/product.api';

// ─── Query Hooks ──────────────────────────────────────────────────────────────

/**
 * Fetch paginated product list with optional filters
 */
export function useProducts(params?: ProductQueryParams, options?: { enabled?: boolean }) {
  return useQuery<PaginatedProductsResponse, ApiError>({
    queryKey: productKeys.list(params),
    queryFn: () => productApi.getAll(params),
    ...options,
  });
}

/**
 * Browse products page-by-page while keeping all loaded pages available.
 * Changing a filter creates a new query and resets pagination automatically.
 */
export function useInfiniteProducts(
  params: Omit<ProductQueryParams, 'page'> = {},
  options?: { enabled?: boolean },
) {
  return useInfiniteQuery<PaginatedProductsResponse, ApiError>({
    queryKey: [...productKeys.list(params), 'infinite'],
    queryFn: ({ pageParam }) => productApi.getAll({ ...params, page: pageParam as number }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    ...options,
  });
}

/**
 * Fetch a single product by ID
 * Only runs when `id` is truthy
 */
export function useProduct(id: string) {
  return useQuery<Product, ApiError>({
    queryKey: productKeys.detail(id),
    queryFn: () => productApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useProductsByIds(ids: string[], options?: { enabled?: boolean }) {
  return useQuery<Product[], ApiError>({
    queryKey: [...productKeys.lists(), 'by-ids', ids],
    queryFn: () => productApi.getByIds(ids),
    enabled: ids.length > 0 && (options?.enabled ?? true),
  });
}

export function useGetProductBySlug(slug: string) {
  return useQuery<Product, ApiError>({
    queryKey: productKeys.detail(slug),
    queryFn: () => productApi.getBySlug(slug),
    enabled: Boolean(slug),
  });
}
/**
 * Fetch product statistics by ID
 */
export function useProductStats(id: string) {
  return useQuery<ProductStats, ApiError>({
    queryKey: productKeys.stats(id),
    queryFn: () => productApi.getStats(id),
    enabled: Boolean(id),
  });
}

/**
 * Fetch global product statistics
 */
export function useGlobalProductStats() {
  return useQuery<GlobalProductStats, ApiError>({
    queryKey: productKeys.globalStats(),
    queryFn: () => productApi.getGlobalStats(),
  });
}

// ─── Mutation Hooks ───────────────────────────────────────────────────────────

/**
 * Create a new product — invalidates the product list cache on success
 */
export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation<Product, ApiError, CreateProductFormPayload>({
    mutationFn: (payload) => productApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
  });
}

/**
 * Update an existing product — invalidates list and detail caches on success
 */
export function useUpdateProduct(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Product, ApiError, UpdateProductFormPayload>({
    mutationFn: (payload) => productApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() });
      queryClient.invalidateQueries({ queryKey: productKeys.details() });
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
      queryClient.setQueryData(productKeys.detail(updated.id), updated);
      queryClient.setQueryData(productKeys.detail(updated.slug), updated);
    },
  });
}

/**
 * Delete a product (soft delete) — invalidates list cache on success
 */
export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation<void, ApiError, string>({
    mutationFn: (id) => productApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.lists() });
    },
  });
}
