import {
  http,
  type Brand,
  type BrandQueryParams,
  type BrandStats,
  type CreateBrandPayload,
  type PaginatedBrandsResponse,
  type UpdateBrandPayload,
} from '@repo/shared';

export type {
  Brand,
  BrandQueryParams,
  BrandStats,
  CreateBrandPayload,
  PaginatedBrandsResponse,
  UpdateBrandPayload,
};

export const brandKeys = {
  all: ['brands'] as const,
  lists: () => [...brandKeys.all, 'list'] as const,
  list: (params?: BrandQueryParams) => [...brandKeys.lists(), params] as const,
  details: () => [...brandKeys.all, 'detail'] as const,
  detail: (id: string) => [...brandKeys.details(), id] as const,
  stats: () => [...brandKeys.all, 'stats'] as const,
};

export const brandApi = {
  getAll: async (params?: BrandQueryParams): Promise<PaginatedBrandsResponse> => {
    const { data } = await http.get<PaginatedBrandsResponse>('/brand', { params });
    return data;
  },

  getStats: async (): Promise<BrandStats> => {
    const { data } = await http.get<BrandStats>('/brand/stats');
    return data;
  },

  getById: async (id: string): Promise<Brand> => {
    const { data } = await http.get<{ data: Brand }>(`/brand/${id}`);
    return data.data;
  },

  create: async (payload: CreateBrandPayload): Promise<Brand> => {
    const { data } = await http.post<{ data: Brand }>('/brand', payload);
    return data.data;
  },

  update: async (id: string, payload: UpdateBrandPayload): Promise<Brand> => {
    const { data } = await http.patch<{ data: Brand }>(`/brand/${id}`, payload);
    return data.data;
  },

  remove: async (id: string): Promise<void> => {
    await http.delete(`/brand/${id}`);
  },
};
