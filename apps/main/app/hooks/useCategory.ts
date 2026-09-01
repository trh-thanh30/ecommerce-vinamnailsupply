import { useQuery } from '@tanstack/react-query';
import { categoryApi } from '../api/category.api';
import { CategoryQueryParams } from '@repo/shared';

/**
 * Hook to fetch a list of categories
 * @param params Query parameters for filtering, sorting, and pagination
 */
export const useCategories = (params?: CategoryQueryParams, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['categories', params],
    queryFn: () => categoryApi.getCategories(params),
    placeholderData: (previousData) => previousData,
    ...options,
  });
};

/**
 * Hook to fetch categories in a tree structure
 */
export const useCategoryTree = () => {
  return useQuery({
    queryKey: ['categoryTree'],
    queryFn: () => categoryApi.getCategoryTree(),
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Hook to fetch a single category by its slug
 * @param slug The category slug
 */
export const useCategoryBySlug = (slug: string | null, options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: ['category', slug],
    queryFn: () => categoryApi.getCategoryBySlug(slug!),
    placeholderData: (previousData) => previousData,
    ...options,
    enabled: (options?.enabled ?? true) && !!slug,
  });
};
