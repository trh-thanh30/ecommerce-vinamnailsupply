import { useQuery } from '@tanstack/react-query';
import { productApi } from '../api/product.api';
import { ProductQueryParams } from '@repo/shared';

/**
 * Hook to fetch a list of products
 * @param params Query parameters for filtering, sorting, and pagination
 */
export const useProducts = (params?: ProductQueryParams, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => productApi.getProducts(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

/**
 * Hook to fetch a single product by its slug
 * @param slug The product slug
 */
export const useProductBySlug = (slug: string | null, options?: { includeDiscount?: boolean }) => {
  return useQuery({
    queryKey: ['product', slug, options?.includeDiscount],
    queryFn: () => productApi.getProductBySlug(slug!, options),
    enabled: !!slug,
  });
};
