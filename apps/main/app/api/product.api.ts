import {
  http,
  type ApiResponse,
  type PaginatedProductsResponse,
  type Product,
  type ProductFeedQueryParams,
  type ProductFeedResponse,
  type ProductQueryParams,
} from '@repo/shared';

export const productApi = {
  /**
   * Fetch a paginated list of products with optional filters
   */
  getProducts: async (params?: ProductQueryParams, options?: { signal?: AbortSignal }) => {
    const response = await http.get<PaginatedProductsResponse>('/products', {
      params,
      signal: options?.signal,
    });
    return response.data;
  },

  getProductsByIds: async (ids: string[]) => {
    if (ids.length === 0) return [];
    const response = await http.get<PaginatedProductsResponse>('/products', {
      params: { ids: ids.join(','), limit: Math.min(ids.length, 60) },
    });
    const productById = new Map(response.data.data.map((product) => [product.id, product]));
    return ids.flatMap((id) => {
      const product = productById.get(id);
      return product ? [product] : [];
    });
  },

  getProductFeed: async (params?: ProductFeedQueryParams) => {
    const response = await http.get<ProductFeedResponse>('/products/feed', {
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

  getRelatedProducts: async (productId: string, limit = 20) => {
    const response = await http.get<ApiResponse<Product[]>>(
      `/products/${encodeURIComponent(productId)}/related`,
      { params: { limit } },
    );

    return response.data.data ?? [];
  },

  /**
   * Record one deduplicated browser view for a product.
   */
  recordProductView: async (productId: string) => {
    const response = await http.post<ApiResponse<{ counted: boolean; view_count?: number }>>(
      `/products/${productId}/views`,
    );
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
