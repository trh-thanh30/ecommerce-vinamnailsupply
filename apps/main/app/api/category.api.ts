import { http, type ApiResponse, type PaginatedResponse } from '@repo/shared';
import { type Category, type CategoryQueryParams } from '@repo/shared';

export const categoryApi = {
  /**
   * Fetch a paginated list of categories with optional filters
   */
  getCategories: async (params?: CategoryQueryParams) => {
    const response = await http.get<PaginatedResponse<Category>>('/categories', {
      params,
    });
    return response.data;
  },

  /**
   * Fetch a single category by its slug
   */
  getCategoryBySlug: async (slug: string) => {
    const response = await http.get<ApiResponse<Category>>(`/categories/slug/${slug}`);
    if (!response.data.data) {
      throw new Error(response.data.message || 'Category not found');
    }
    return response.data.data;
  },

  /**
   * Fetch categories in a tree structure
   */
  getCategoryTree: async () => {
    const response = await http.get<ApiResponse<Category[]>>('/categories/tree');
    return response.data.data;
  },
};
