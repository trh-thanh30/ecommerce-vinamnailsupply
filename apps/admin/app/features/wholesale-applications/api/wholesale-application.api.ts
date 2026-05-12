import { http } from '@repo/shared';

export type WholesaleApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface WholesaleApplicationUser {
  id: string;
  email: string;
  username?: string | null;
  full_name?: string | null;
}

export interface WholesaleApplicationCustomer {
  id: string;
  email: string;
  username: string;
  phone?: string | null;
  customer_tier: 'MEMBER' | 'WHOLESALE';
  user_id?: string | null;
  user?: {
    is_verified: boolean;
  } | null;
}

export interface WholesaleApplication {
  id: string;
  customer_id?: string | null;
  full_name: string;
  email: string;
  phone: string;
  postcode: string;
  address: string;
  business_name: string;
  message?: string | null;
  status: WholesaleApplicationStatus;
  reviewed_by_id?: string | null;
  reviewed_at?: string | null;
  admin_note?: string | null;
  created_at: string;
  updated_at: string;
  customer?: WholesaleApplicationCustomer | null;
  reviewed_by?: WholesaleApplicationUser | null;
}

export interface WholesaleApplicationQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: WholesaleApplicationStatus;
  customer_id?: string;
  sort_by?: 'created_at' | 'updated_at' | 'status' | 'business_name' | 'email';
  sort?: 'asc' | 'desc';
}

export interface WholesaleApplicationListPayload {
  items: WholesaleApplication[];
  meta: {
    total: number;
    page: number;
    limit: number;
    last_page: number;
  };
}

export interface PaginatedWholesaleApplicationsResponse {
  success: boolean;
  data: WholesaleApplicationListPayload;
}

export interface ReviewWholesaleApplicationPayload {
  admin_note?: string;
}

export const wholesaleApplicationKeys = {
  all: ['wholesale-applications'] as const,
  lists: () => [...wholesaleApplicationKeys.all, 'list'] as const,
  list: (params?: WholesaleApplicationQueryParams) =>
    [...wholesaleApplicationKeys.lists(), params] as const,
  details: () => [...wholesaleApplicationKeys.all, 'detail'] as const,
  detail: (id: string) => [...wholesaleApplicationKeys.details(), id] as const,
};

export const wholesaleApplicationApi = {
  getAll: async (
    params?: WholesaleApplicationQueryParams,
  ): Promise<PaginatedWholesaleApplicationsResponse> => {
    const { data } = await http.get<PaginatedWholesaleApplicationsResponse>(
      '/wholesale-applications/admin',
      { params },
    );
    return data;
  },

  approve: async (
    id: string,
    payload?: ReviewWholesaleApplicationPayload,
  ): Promise<WholesaleApplication> => {
    const { data } = await http.patch<{ data: WholesaleApplication }>(
      `/wholesale-applications/admin/${id}/approve`,
      payload ?? {},
    );
    return data.data;
  },

  reject: async (
    id: string,
    payload?: ReviewWholesaleApplicationPayload,
  ): Promise<WholesaleApplication> => {
    const { data } = await http.patch<{ data: WholesaleApplication }>(
      `/wholesale-applications/admin/${id}/reject`,
      payload ?? {},
    );
    return data.data;
  },
};
