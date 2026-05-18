import { useQuery } from '@tanstack/react-query';
import { brandApi } from '../api/brand.api';
import { type BrandQueryParams } from '@repo/shared';

/**
 * Hook to fetch a list of brands
 * @param params Query parameters for filtering, sorting, and pagination
 */
export const useBrands = (params?: BrandQueryParams, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['brands', params],
    queryFn: () => brandApi.getBrands(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

/**
 * Hook to fetch a single brand by its ID
 * @param id The brand ID
 */
export const useBrandById = (id: string | null) => {
  return useQuery({
    queryKey: ['brand', id],
    queryFn: () => brandApi.getBrandById(id!),
    enabled: !!id,
  });
};

/**
 * Hook to fetch a single brand by its slug
 * @param slug The brand slug
 */
export const useBrandBySlug = (slug: string | null) => {
  return useQuery({
    queryKey: ['brand', 'slug', slug],
    queryFn: () => brandApi.getBrandBySlug(slug!),
    enabled: !!slug,
  });
};
