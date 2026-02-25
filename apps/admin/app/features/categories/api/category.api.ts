import {
  http,
  type Category,
  type CategoryQueryParams,
  type CategoryTree,
  type CreateCategoryPayload,
  type PaginatedCategoriesResponse,
  type UpdateCategoryPayload,
} from '@repo/shared';

export type {
  Category,
  CategoryQueryParams,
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
    const { data } = await http.get<CategoryTree[]>('/categories/tree');
    return data;
  },

  /**
   * Get category by ID
   */
  getById: async (id: string): Promise<Category> => {
    const { data } = await http.get<Category>(`/categories/${id}`);
    return data;
  },

  /**
   * Create category
   */
  create: async (payload: CreateCategoryPayload): Promise<Category> => {
    const { data } = await http.post<Category>('/categories', payload);
    return data;
  },

  /**
   * Update category
   */
  update: async (id: string, payload: UpdateCategoryPayload): Promise<Category> => {
    const { data } = await http.patch<Category>(`/categories/${id}`, payload);
    return data;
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
};
