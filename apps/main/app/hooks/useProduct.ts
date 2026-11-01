import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../(shop)/store/useAuthStore';
import { productApi } from '../api/product.api';
import {
  tokenStore,
  type Product,
  type ProductFeedQueryParams,
  type ProductQueryParams,
} from '@repo/shared';

const usePricingTier = () => useAuthStore((state) => state.user?.customer_tier ?? 'GUEST');

export const isInvalidProductFeedCursorError = (error: unknown) => {
  if (!error || typeof error !== 'object') return false;

  const response = (
    error as {
      response?: { status?: number; data?: unknown };
    }
  ).response;

  return response?.status === 422 && JSON.stringify(response.data ?? '').includes('Invalid cursor');
};

/**
 * Hook to fetch a list of products
 * @param params Query parameters for filtering, sorting, and pagination
 */
export const useProducts = (params?: ProductQueryParams, options?: { enabled?: boolean }) => {
  const pricingTier = usePricingTier();

  return useQuery({
    queryKey: ['products', params, pricingTier],
    queryFn: () => productApi.getProducts(params),
    staleTime: 2 * 60 * 1000,
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

export const useProductsByIds = (ids: string[], options?: { enabled?: boolean }) => {
  const pricingTier = usePricingTier();

  return useQuery({
    queryKey: ['products', 'by-ids', ids, pricingTier],
    queryFn: () => productApi.getProductsByIds(ids),
    enabled: ids.length > 0,
    staleTime: 2 * 60 * 1000,
    ...options,
  });
};

export const useInfiniteProducts = (
  params: Omit<ProductFeedQueryParams, 'cursor'>,
  options?: { enabled?: boolean },
) => {
  const pricingTier = usePricingTier();

  return useInfiniteQuery({
    queryKey: ['products', 'feed', params, pricingTier],
    queryFn: ({ pageParam }) => productApi.getProductFeed({ ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasNextPage ? (lastPage.pagination.nextCursor ?? undefined) : undefined,
    retry: (failureCount, error) => !isInvalidProductFeedCursorError(error) && failureCount < 3,
    ...options,
  });
};

/**
 * Hook to fetch a single product by its slug
 * @param slug The product slug
 */
export const useProductBySlug = (
  slug: string | null,
  options?: {
    includeDiscount?: boolean;
    initialData?: Product;
  },
) => {
  const pricingTier = usePricingTier();
  const shouldRefreshPersonalizedPrice =
    Boolean(options?.initialData) && tokenStore.hasRefreshToken();

  return useQuery({
    queryKey: ['product', slug, options?.includeDiscount, pricingTier],
    queryFn: () => productApi.getProductBySlug(slug!, options),
    enabled: !!slug,
    initialData: options?.initialData,
    staleTime: options?.initialData ? 60_000 : undefined,
    refetchOnMount: shouldRefreshPersonalizedPrice ? 'always' : false,
  });
};

export const useRelatedProducts = (productId: string, limit = 20) => {
  const pricingTier = usePricingTier();

  return useQuery({
    queryKey: ['products', 'related', productId, limit, pricingTier],
    queryFn: () => productApi.getRelatedProducts(productId, limit),
    enabled: Boolean(productId),
  });
};

export const usePopularSuggestions = () => {
  return useQuery({
    queryKey: ['products', 'popular-suggestions'],
    queryFn: productApi.getPopularSuggestions,
    staleTime: 5 * 60 * 1000,
  });
};
