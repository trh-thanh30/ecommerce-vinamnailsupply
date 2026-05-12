import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  reviewApi,
  type CreateReviewPayload,
  type CreateReviewReportPayload,
  type UpdateReviewPayload,
} from '../api/review.api';
import { ReviewQueryParams } from '@repo/shared';
import { useAuthStore } from '../(shop)/store/useAuthStore';

/**
 * Hook to fetch reviews for a specific product
 */
export const useReviews = (productId: string, params?: ReviewQueryParams) => {
  const userId = useAuthStore((state) => state.user?.id ?? null);

  return useQuery({
    queryKey: ['reviews', productId, params, userId],
    queryFn: () => reviewApi.getProductReviews(productId, params),
    enabled: !!productId,
  });
};

/**
 * Hook to fetch review statistics for a product
 */
export const useReviewStats = (productId: string) => {
  return useQuery({
    queryKey: ['review-stats', productId],
    queryFn: () => reviewApi.getProductReviewStats(productId),
    enabled: !!productId,
  });
};

/**
 * Hook to check if an order item can be reviewed
 */
export const useCanReview = (orderItemId: string | null) => {
  return useQuery({
    queryKey: ['can-review', orderItemId],
    queryFn: () => reviewApi.checkCanReview(orderItemId!),
    enabled: !!orderItemId,
  });
};

/**
 * Hook to create a new review
 */
export const useCreateReview = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateReviewPayload) => reviewApi.createReview(data),
    onSuccess: (_, variables) => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['reviews', variables.product_id] });
      queryClient.invalidateQueries({ queryKey: ['review-stats', variables.product_id] });
      queryClient.invalidateQueries({ queryKey: ['can-review', variables.order_item_id] });
      queryClient.invalidateQueries({ queryKey: ['can-review'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
};

/**
 * Hook to update an existing review
 */
export const useUpdateReview = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateReviewPayload; productId: string }) =>
      reviewApi.updateReview(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', variables.productId] });
      queryClient.invalidateQueries({ queryKey: ['review-stats', variables.productId] });
      queryClient.invalidateQueries({ queryKey: ['can-review'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
};

/**
 * Hook to report a review for moderation
 */
export const useReportReview = () => {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateReviewReportPayload }) =>
      reviewApi.reportReview(id, data),
  });
};
