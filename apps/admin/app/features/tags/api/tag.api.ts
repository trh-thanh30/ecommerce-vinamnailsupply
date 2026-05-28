import { http, type PaginatedResponse } from '@repo/shared';

export interface Tag {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface TagQueryParams {
  page?: number;
  limit?: number;
  q?: string;
}

export type PaginatedTagsResponse = PaginatedResponse<Tag>;

export const tagKeys = {
  all: ['tags'] as const,
  lists: () => [...tagKeys.all, 'list'] as const,
  list: (params?: TagQueryParams) => [...tagKeys.lists(), params] as const,
};

export const tagApi = {
  getAll: async (params?: TagQueryParams): Promise<PaginatedTagsResponse> => {
    const { data } = await http.get<PaginatedTagsResponse>('/tags', { params });
    return data;
  },
};
