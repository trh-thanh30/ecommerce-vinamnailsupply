import { ApiError } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';
import { tagApi, tagKeys, type PaginatedTagsResponse, type TagQueryParams } from '../api/tag.api';

export function useTags(params?: TagQueryParams) {
  return useQuery<PaginatedTagsResponse, ApiError>({
    queryKey: tagKeys.list(params),
    queryFn: () => tagApi.getAll(params),
  });
}
