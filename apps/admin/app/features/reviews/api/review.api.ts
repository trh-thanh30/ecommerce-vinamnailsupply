import {
  http,
  type AdminReviewQueryParams,
  type PaginatedAdminReviewsResponse,
  type Review,
} from '@repo/shared';

export type { AdminReviewQueryParams, PaginatedAdminReviewsResponse, Review };

export const reviewKeys = {
  all: ['reviews'] as const,
  lists: () => [...reviewKeys.all, 'list'] as const,
  list: (params?: AdminReviewQueryParams) => [...reviewKeys.lists(), params] as const,
  details: () => [...reviewKeys.all, 'detail'] as const,
  detail: (id: string) => [...reviewKeys.details(), id] as const,
};

export const adminReviewApi = {
  getAll: async (params?: AdminReviewQueryParams): Promise<PaginatedAdminReviewsResponse> => {
    const { data } = await http.get<PaginatedAdminReviewsResponse>('/review/admin', { params });
    return data;
  },

  getById: async (id: string): Promise<Review> => {
    const { data } = await http.get<{ data: Review }>(`/review/admin/${id}`);
    return data.data;
  },

  approve: async (id: string): Promise<Review> => {
    const { data } = await http.patch<{ data: Review }>(`/review/${id}/approve`);
    return data.data;
  },

  removeFromStorefront: async (id: string): Promise<Review> => {
    const { data } = await http.patch<{ data: Review }>(`/review/admin/${id}/remove`);
    return data.data;
  },

  remove: async (id: string): Promise<void> => {
    await http.delete(`/review/admin/${id}`);
  },
};
