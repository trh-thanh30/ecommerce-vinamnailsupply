import {
  http,
  type Category,
  type CategoryQueryParams,
  type CategoryStats,
  type CategoryTree,
  type CreateCategoryPayload,
  type PaginatedCategoriesResponse,
  type UpdateCategoryPayload,
} from '@repo/shared';

export type {
  Category,
  CategoryQueryParams,
  CategoryStats,
  CategoryTree,
  CreateCategoryPayload,
  PaginatedCategoriesResponse,
  UpdateCategoryPayload,
};

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const categoryKeys = {
  all: ['categories'] as const,
  lists: () => [...categoryKeys.all, 'list'] as const,
  list: (params?: CategoryQueryParams) => [...categoryKeys.lists(), params] as const,
  trees: () => [...categoryKeys.all, 'tree'] as const,
  details: () => [...categoryKeys.all, 'detail'] as const,
  detail: (id: string) => [...categoryKeys.details(), id] as const,
  stats: () => [...categoryKeys.all, 'stats'] as const,
};

// ─── API ──────────────────────────────────────────────────────────────────────

export const categoryApi = {
  /**
   * Get flat list of categories
   */
  getAll: async (params?: CategoryQueryParams): Promise<PaginatedCategoriesResponse> => {
    const { data } = await http.get<PaginatedCategoriesResponse>('/categories', { params });
    return data;
  },

  /**
   * Get categories in tree structure
   */
  getTree: async (): Promise<CategoryTree[]> => {
    const { data } = await http.get<{ data: CategoryTree[] }>('/categories/tree');
    return data.data;
  },

  /**
   * Get category by ID
   */
  getById: async (id: string): Promise<Category> => {
    const { data } = await http.get<{ data: Category }>(`/categories/${id}`);
    return data.data;
  },

  /**
   * Create category
   */
  create: async (payload: CreateCategoryPayload): Promise<Category> => {
    const { data } = await http.post<{ data: Category }>('/categories', payload);
    return data.data;
  },

  /**
   * Update category
   */
  update: async (id: string, payload: UpdateCategoryPayload): Promise<Category> => {
    const { data } = await http.patch<{ data: Category }>(`/categories/${id}`, payload);
    return data.data;
  },

  /**
   * Remove category
   */
  remove: async (id: string): Promise<void> => {
    await http.delete(`/categories/${id}`);
  },

  /**
   * Reorder categories
   */
  reorder: async (orders: { id: string; sort_order: number }[]): Promise<void> => {
    await http.post('/categories/reorder', orders);
  },

  /**
   * Get category stats from all DB records
   */
  getStats: async (): Promise<CategoryStats> => {
    const { data } = await http.get<CategoryStats>('/categories/stats');
    return data;
  },
};
