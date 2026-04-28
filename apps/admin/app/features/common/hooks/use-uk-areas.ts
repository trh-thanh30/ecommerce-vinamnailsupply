import { useQuery } from '@tanstack/react-query';
import { commonApi } from '../api/common.api';

export function useUkAreas(query: string) {
  return useQuery({
    queryKey: ['uk-areas', query],
    queryFn: () => commonApi.getUkAreas(query),
    enabled: query.length >= 1,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
}
