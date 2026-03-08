import {
  http,
  type CreateProductVariantPayload,
  type PaginatedVariantsResponse,
  type ProductVariant,
  type UpdateProductVariantPayload,
} from '@repo/shared';

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const variantKeys = {
  all: ['variants'] as const,
  lists: () => [...variantKeys.all, 'list'] as const,
  list: (productId: string) => [...variantKeys.lists(), productId] as const,
  details: () => [...variantKeys.all, 'detail'] as const,
  detail: (id: string) => [...variantKeys.details(), id] as const,
};

// ─── API ──────────────────────────────────────────────────────────────────────

export const variantApi = {
  /**
   * Get all variants for a specific product
   */
  getByProductId: async (productId: string): Promise<PaginatedVariantsResponse> => {
    const { data } = await http.get<PaginatedVariantsResponse>(`/product-variants`, {
      params: { product_id: productId },
    });
    return data;
  },

  /**
   * Get a single variant by ID
   */
  getById: async (id: string): Promise<ProductVariant> => {
    const { data } = await http.get<ProductVariant>(`/product-variants/${id}`);
    return data;
  },

  /**
   * Create a new product variant
   */
  create: async (payload: CreateProductVariantPayload): Promise<ProductVariant> => {
    const { data } = await http.post<ProductVariant>('/product-variants', payload);
    return data;
  },

  /**
   * Update an existing product variant
   */
  update: async (id: string, payload: UpdateProductVariantPayload): Promise<ProductVariant> => {
    const { data } = await http.patch<ProductVariant>(`/product-variants/${id}`, payload);
    return data;
  },

  /**
   * Remove a product variant (soft delete)
   */
  remove: async (id: string): Promise<void> => {
    await http.delete(`/product-variants/${id}`);
  },
};
