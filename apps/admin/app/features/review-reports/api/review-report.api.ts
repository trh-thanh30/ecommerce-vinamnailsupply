import { http, type Review } from '@repo/shared';

export type ReviewReportStatus = 'PENDING' | 'RESOLVED' | 'REJECTED';
export type ReviewReportReason = 'SPAM' | 'OFFENSIVE' | 'FAKE' | 'IRRELEVANT' | 'OTHER';

export interface ReviewReportUser {
  id: string;
  email: string;
  username?: string | null;
  full_name?: string | null;
}

export interface ReviewReport {
  id: string;
  review_id: string;
  reporter_user_id: string;
  reason: ReviewReportReason;
  description?: string | null;
  status: ReviewReportStatus;
  resolved_by_id?: string | null;
  resolved_at?: string | null;
  resolution_note?: string | null;
  created_at: string;
  updated_at: string;
  reporter?: ReviewReportUser | null;
  resolved_by?: ReviewReportUser | null;
  review?: Review | null;
}

export interface ReviewReportQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: ReviewReportStatus;
  reason?: ReviewReportReason;
  review_id?: string;
  product_id?: string;
  reporter_user_id?: string;
  sort_by?: 'created_at' | 'updated_at' | 'status';
  sort?: 'asc' | 'desc';
}

export interface ReviewReportListPayload {
  items: ReviewReport[];
  meta: {
    total: number;
    page: number;
    limit: number;
    last_page: number;
  };
}

export interface PaginatedReviewReportsResponse {
  success: boolean;
  data: ReviewReportListPayload;
}

export interface ResolveReviewReportPayload {
  resolution_note?: string;
}

export const reviewReportKeys = {
  all: ['review-reports'] as const,
  lists: () => [...reviewReportKeys.all, 'list'] as const,
  list: (params?: ReviewReportQueryParams) => [...reviewReportKeys.lists(), params] as const,
  details: () => [...reviewReportKeys.all, 'detail'] as const,
  detail: (id: string) => [...reviewReportKeys.details(), id] as const,
};

export const reviewReportApi = {
  getAll: async (params?: ReviewReportQueryParams): Promise<PaginatedReviewReportsResponse> => {
    const { data } = await http.get<PaginatedReviewReportsResponse>('/review-reports/admin', {
      params,
    });
    return data;
  },

  resolve: async (id: string, payload?: ResolveReviewReportPayload): Promise<ReviewReport> => {
    const { data } = await http.patch<{ data: ReviewReport }>(
      `/review-reports/admin/${id}/resolve`,
      payload ?? {},
    );
    return data.data;
  },

  reject: async (id: string, payload?: ResolveReviewReportPayload): Promise<ReviewReport> => {
    const { data } = await http.patch<{ data: ReviewReport }>(
      `/review-reports/admin/${id}/reject`,
      payload ?? {},
    );
    return data.data;
  },
};
