import { http, type ApiResponse, type PaginatedResponse } from '@repo/shared';
import { type Brand, type BrandQueryParams } from '@repo/shared';

export const brandApi = {
  /**
   * Fetch a paginated list of brands
   */
  getBrands: async (params?: BrandQueryParams) => {
    const response = await http.get<PaginatedResponse<Brand>>('/brand', {
      params,
    });
    return response.data;
  },

  /**
   * Fetch a single brand by ID
   */
  getBrandById: async (id: string) => {
    const response = await http.get<Brand>(`/brand/${id}`);
    return response.data;
  },

  /**
   * Fetch a single brand by slug
   */
  getBrandBySlug: async (slug: string) => {
    const response = await http.get<ApiResponse<Brand>>(`/brand/slug/${slug}`);
    if (!response.data.data) {
      throw new Error(response.data.message || 'Brand not found');
    }
    return response.data.data;
  },
};
