import { ApiError } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';
import { catalogApi, type CatalogSearchResponse } from '../api/catalog.api';

export function useCatalogSearch(query: string) {
  const normalizedQuery = query.trim();

  return useQuery<CatalogSearchResponse, ApiError>({
    queryKey: ['catalog-search', normalizedQuery],
    queryFn: () => catalogApi.search(normalizedQuery),
    enabled: normalizedQuery.length >= 1,
    staleTime: 30 * 1000,
  });
}
