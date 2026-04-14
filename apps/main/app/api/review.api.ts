import { http, type ApiResponse, type PaginatedResponse } from '@repo/shared';
import {
  type Review,
  type ReviewStats,
  type CreateReviewDto,
  type ReviewQueryParams,
  type CanReviewResponse,
} from '@repo/shared';

export const reviewApi = {
  /**
   * Fetch a paginated list of reviews for a specific product
   */
  getProductReviews: async (productId: string, params?: ReviewQueryParams) => {
    const response = await http.get<PaginatedResponse<Review>>(`/review/product/${productId}`, {
      params,
    });
    return response.data;
  },

  /**
   * Fetch aggregate rating statistics for a product
   */
  getProductReviewStats: async (productId: string) => {
    const response = await http.get<ApiResponse<ReviewStats>>(`/review/product/${productId}/stats`);
    return response.data.data;
  },

  /**
   * Check if an order item is eligible for review
   */
  checkCanReview: async (orderItemId: string) => {
    const response = await http.get<ApiResponse<CanReviewResponse>>(
      `/review/can-review/${orderItemId}`,
    );
    return response.data.data;
  },

  /**
   * Submit a new review
   */
  createReview: async (data: CreateReviewDto) => {
    const response = await http.post<ApiResponse<Review>>('/review', data);
    return response.data.data;
  },

  /**
   * Update an existing review
   */
  updateReview: async (id: string, data: Partial<CreateReviewDto>) => {
    const response = await http.patch<ApiResponse<Review>>(`/review/${id}`, data);
    return response.data.data;
  },
};
