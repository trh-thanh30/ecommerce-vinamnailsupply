import { useQuery } from '@tanstack/react-query';
import { brandApi } from '../api/brand.api';
import { type BrandQueryParams } from '@repo/shared';

/**
 * Hook to fetch a list of brands
 * @param params Query parameters for filtering, sorting, and pagination
 */
export const useBrands = (params?: BrandQueryParams) => {
  return useQuery({
    queryKey: ['brands', params],
    queryFn: () => brandApi.getBrands(params),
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
