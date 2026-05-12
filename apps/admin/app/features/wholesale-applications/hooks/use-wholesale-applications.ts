import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  wholesaleApplicationApi,
  wholesaleApplicationKeys,
  type PaginatedWholesaleApplicationsResponse,
  type ReviewWholesaleApplicationPayload,
  type WholesaleApplication,
  type WholesaleApplicationQueryParams,
} from '../api/wholesale-application.api';

export function useWholesaleApplications(params?: WholesaleApplicationQueryParams) {
  return useQuery<PaginatedWholesaleApplicationsResponse, ApiError>({
    queryKey: wholesaleApplicationKeys.list(params),
    queryFn: () => wholesaleApplicationApi.getAll(params),
  });
}

export function useApproveWholesaleApplication() {
  const queryClient = useQueryClient();

  return useMutation<
    WholesaleApplication,
    ApiError,
    { id: string; payload?: ReviewWholesaleApplicationPayload }
  >({
    mutationFn: ({ id, payload }) => wholesaleApplicationApi.approve(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: wholesaleApplicationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: wholesaleApplicationKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useRejectWholesaleApplication() {
  const queryClient = useQueryClient();

  return useMutation<
    WholesaleApplication,
    ApiError,
    { id: string; payload?: ReviewWholesaleApplicationPayload }
  >({
    mutationFn: ({ id, payload }) => wholesaleApplicationApi.reject(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: wholesaleApplicationKeys.lists() });
      queryClient.invalidateQueries({ queryKey: wholesaleApplicationKeys.detail(id) });
    },
  });
}
