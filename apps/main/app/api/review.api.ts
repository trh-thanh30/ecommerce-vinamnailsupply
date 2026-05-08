import {
  http,
  type ApiResponse,
  type CanReviewResponse,
  type CreateReviewDto,
  type Review,
  type ReviewQueryParams,
  type ReviewStats,
} from '@repo/shared';

export interface CreateReviewPayload extends CreateReviewDto {
  imageFiles?: File[];
}

export interface UpdateReviewPayload extends Partial<CreateReviewDto> {
  imageFiles?: File[];
}

export type ReviewReportReason = 'SPAM' | 'OFFENSIVE' | 'FAKE' | 'IRRELEVANT' | 'OTHER';

export interface CreateReviewReportPayload {
  reason: ReviewReportReason;
  description?: string;
}

export interface ReviewReportResponse {
  reported: boolean;
  report: {
    id: string;
    review_id: string;
    reason: ReviewReportReason;
    status: 'PENDING' | 'RESOLVED' | 'REJECTED';
  };
  notification_id: string;
}

export interface ReviewListResponse {
  items: Review[];
  meta: {
    total: number;
    page: number;
    last_page: number;
  };
}

export const reviewApi = {
  /**
   * Fetch a paginated list of reviews for a specific product
   */
  getProductReviews: async (productId: string, params?: ReviewQueryParams) => {
    const response = await http.get<ApiResponse<ReviewListResponse>>(
      `/review/product/${productId}`,
      {
        params,
      },
    );
    if (!response.data.data) {
      throw new Error(response.data.message || 'Failed to load reviews');
    }
    return response.data.data;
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
  createReview: async (data: CreateReviewPayload) => {
    const hasFiles = Array.isArray(data.imageFiles) && data.imageFiles.length > 0;

    if (!hasFiles) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { imageFiles, ...payload } = data;
      const response = await http.post<ApiResponse<Review>>('/review', payload);
      return response.data.data;
    }

    const formData = new FormData();
    formData.append('product_id', data.product_id);
    formData.append('order_item_id', data.order_item_id);
    formData.append('rating', String(data.rating));

    if (data.title) {
      formData.append('title', data.title);
    }
    if (data.content) {
      formData.append('content', data.content);
    }
    if (data.images?.length) {
      formData.append('images', JSON.stringify(data.images));
    }
    for (const file of data.imageFiles || []) {
      formData.append('images', file);
    }

    const response = await http.post<ApiResponse<Review>>('/review', formData, {
      headers: { 'Content-Type': undefined },
    });
    return response.data.data;
  },

  /**
   * Update an existing review
   */
  updateReview: async (id: string, data: UpdateReviewPayload) => {
    const hasFiles = Array.isArray(data.imageFiles) && data.imageFiles.length > 0;

    if (!hasFiles) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { imageFiles, ...payload } = data;
      const response = await http.patch<ApiResponse<Review>>(`/review/${id}`, payload);
      return response.data.data;
    }

    const formData = new FormData();

    if (data.rating !== undefined) {
      formData.append('rating', String(data.rating));
    }
    if (data.order_item_id !== undefined) {
      formData.append('order_item_id', data.order_item_id);
    }
    if (data.title !== undefined) {
      formData.append('title', data.title);
    }
    if (data.content !== undefined) {
      formData.append('content', data.content);
    }
    const shouldSendImageIds = data.images !== undefined && (data.images.length > 0 || !hasFiles);

    if (shouldSendImageIds) {
      formData.append('images', JSON.stringify(data.images));
    }
    for (const file of data.imageFiles || []) {
      formData.append('images', file);
    }

    const response = await http.patch<ApiResponse<Review>>(`/review/${id}`, formData, {
      headers: { 'Content-Type': undefined },
    });
    return response.data.data;
  },

  /**
   * Report a review for admin moderation
   */
  reportReview: async (id: string, data: CreateReviewReportPayload) => {
    const response = await http.post<ApiResponse<ReviewReportResponse>>(
      `/review/${id}/report`,
      data,
    );
    return response.data.data;
  },
};
