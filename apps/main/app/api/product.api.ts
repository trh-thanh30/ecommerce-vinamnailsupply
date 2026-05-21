import { http, type ApiResponse, type PaginatedResponse } from '@repo/shared';
import { type Product, type ProductQueryParams } from '@repo/shared';

export const productApi = {
  /**
   * Fetch a paginated list of products with optional filters
   */
  getProducts: async (params?: ProductQueryParams) => {
    const response = await http.get<PaginatedResponse<Product>>('/products', {
      params,
    });
    return response.data;
  },

  /**
   * Fetch a single product by its slug
   */
  getProductBySlug: async (slug: string, options?: { includeDiscount?: boolean }) => {
    const response = await http.get<ApiResponse<Product>>(`/products/slug/${slug}`, {
      params: {
        discount: options?.includeDiscount ? 'true' : undefined,
      },
    });
    if (!response.data.data) {
      throw new Error(response.data.message || 'Product not found');
    }
    return response.data.data;
  },
  /**
   * Fetch popular product and category names as search suggestions
   */
  getPopularSuggestions: async () => {
    const response = await http.get<ApiResponse<string[]>>('/products/views/popular');
    return response.data.data || [];
  },
};
