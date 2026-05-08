import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  reviewReportApi,
  reviewReportKeys,
  type PaginatedReviewReportsResponse,
  type ResolveReviewReportPayload,
  type ReviewReport,
  type ReviewReportQueryParams,
} from '../api/review-report.api';

export function useReviewReports(params?: ReviewReportQueryParams) {
  return useQuery<PaginatedReviewReportsResponse, ApiError>({
    queryKey: reviewReportKeys.list(params),
    queryFn: () => reviewReportApi.getAll(params),
  });
}

export function useResolveReviewReport() {
  const queryClient = useQueryClient();

  return useMutation<ReviewReport, ApiError, { id: string; payload?: ResolveReviewReportPayload }>({
    mutationFn: ({ id, payload }) => reviewReportApi.resolve(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reviewReportKeys.lists() });
      queryClient.invalidateQueries({ queryKey: reviewReportKeys.detail(id) });
    },
  });
}

export function useRejectReviewReport() {
  const queryClient = useQueryClient();

  return useMutation<ReviewReport, ApiError, { id: string; payload?: ResolveReviewReportPayload }>({
    mutationFn: ({ id, payload }) => reviewReportApi.reject(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: reviewReportKeys.lists() });
      queryClient.invalidateQueries({ queryKey: reviewReportKeys.detail(id) });
    },
  });
}
