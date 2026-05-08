import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminReviewApi,
  type AdminReviewQueryParams,
  type PaginatedAdminReviewsResponse,
  reviewKeys,
} from '../api/review.api';

export function useAdminReviews(params?: AdminReviewQueryParams) {
  return useQuery<PaginatedAdminReviewsResponse, ApiError>({
    queryKey: reviewKeys.list(params),
    queryFn: () => adminReviewApi.getAll(params),
  });
}

export function useApproveReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => adminReviewApi.approve(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: reviewKeys.lists() });
      queryClient.invalidateQueries({ queryKey: reviewKeys.detail(id) });
    },
  });
}

export function useDeleteReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => adminReviewApi.remove(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: reviewKeys.lists() });
      queryClient.removeQueries({ queryKey: reviewKeys.detail(id) });
    },
  });
}

export function useRemoveReviewFromStorefront() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => adminReviewApi.removeFromStorefront(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: reviewKeys.lists() });
      queryClient.invalidateQueries({ queryKey: reviewKeys.detail(id) });
    },
  });
}
