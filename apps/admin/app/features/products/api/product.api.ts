import {
  http,
  type CreateProductPayload,
  type PaginatedProductsResponse,
  type Product,
  type ProductQueryParams,
  type ProductStatus,
  type UpdateProductPayload,
} from '@repo/shared';

export type {
  CreateProductPayload,
  PaginatedProductsResponse,
  Product,
  ProductQueryParams,
  ProductStatus,
  UpdateProductPayload,
};

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const productKeys = {
  all: ['products'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (params?: ProductQueryParams) => [...productKeys.lists(), params] as const,
  details: () => [...productKeys.all, 'detail'] as const,
  detail: (id: string) => [...productKeys.details(), id] as const,
};

// ─── API ──────────────────────────────────────────────────────────────────────

export const productApi = {
  /**
   * Get paginated list of products with optional filters
   */
  getAll: async (params?: ProductQueryParams): Promise<PaginatedProductsResponse> => {
    const { data } = await http.get<PaginatedProductsResponse>('/products', { params });
    return data;
  },

  /**
   * Get a single product by ID
   */
  getById: async (id: string): Promise<Product> => {
    const { data } = await http.get<Product>(`/products/${id}`);
    return data;
  },

  /**
   * Create a new product
   */
  create: async (payload: CreateProductPayload): Promise<Product> => {
    const { data } = await http.post<Product>('/products', payload);
    return data;
  },

  /**
   * Update an existing product
   */
  update: async (id: string, payload: UpdateProductPayload): Promise<Product> => {
    const { data } = await http.patch<Product>(`/products/${id}`, payload);
    return data;
  },

  /**
   * Soft-delete a product
   */
  remove: async (id: string): Promise<void> => {
    await http.delete(`/products/${id}`);
  },
};
