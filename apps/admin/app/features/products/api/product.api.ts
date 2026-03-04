import {
  http,
  type CreateProductPayload,
  type GlobalProductStats,
  type PaginatedProductsResponse,
  type Product,
  type ProductQueryParams,
  type ProductStats,
  type ProductStatus,
  type UpdateProductPayload,
} from '@repo/shared';

export type CreateProductFormPayload = Omit<CreateProductPayload, 'tags'> & {
  tags?: string | string[];
  thumbnail_file?: File;
  image_files?: File[];
};

export type UpdateProductFormPayload = Omit<UpdateProductPayload, 'tags'> & {
  tags?: string | string[];
  thumbnail_file?: File;
  image_files?: File[];
};

export type {
  CreateProductPayload,
  GlobalProductStats,
  PaginatedProductsResponse,
  Product,
  ProductQueryParams,
  ProductStats,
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
  stats: (id: string) => [...productKeys.detail(id), 'stats'] as const,
  globalStats: () => [...productKeys.all, 'global-stats'] as const,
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
    const { data } = await http.get<{ data: Product }>(`/products/${id}`);
    return data.data;
  },

  /**
   * Get product statistics
   */
  getStats: async (id: string): Promise<ProductStats> => {
    const { data } = await http.get<{ data: ProductStats }>(`/products/${id}/stats`);
    return data.data;
  },

  /**
   * Get global product statistics
   */
  getGlobalStats: async (): Promise<GlobalProductStats> => {
    const { data } = await http.get<GlobalProductStats>(`/products/stats/global`);
    return data;
  },

  create: async (payload: CreateProductFormPayload): Promise<Product> => {
    // Check if we need to send as FormData (if it contains File objects)
    const hasFiles =
      payload.thumbnail_file || (payload.image_files && payload.image_files.length > 0);

    if (hasFiles) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === 'thumbnail_file' && value instanceof File) {
          formData.append('thumbnail', value);
        } else if (key === 'image_files' && Array.isArray(value)) {
          value.forEach((file) => {
            if (file instanceof File) formData.append('images', file);
          });
        } else if (key === 'tags' && Array.isArray(value)) {
          formData.append(key, value.join(','));
        } else if (key === 'variants' && Array.isArray(value)) {
          // JSON stringify nested variants for multipart/form-data
          formData.append(key, JSON.stringify(value));
        } else if (Array.isArray(value)) {
          value.forEach((val) => formData.append(`${key}[]`, String(val)));
        } else if (key !== 'thumbnail_url' && key !== 'images') {
          formData.append(key, String(value));
        }
      });

      // The global ResponseInterceptor wraps all responses as { success, data: T, message }
      // so response.data is the envelope and response.data.data is the actual product
      const { data } = await http.post<{ data: Product }>('/products', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data;
    }

    // Fallback to standard JSON payload
    const dataToSend = { ...payload };
    delete dataToSend.thumbnail_file;
    delete dataToSend.image_files;

    // Transform arrays into comma separated for tags
    if (Array.isArray(dataToSend.tags)) {
      dataToSend.tags = dataToSend.tags.join(',');
    }

    const { data } = await http.post<{ data: Product }>('/products', dataToSend);
    return data.data;
  },

  /**
   * Update an existing product
   */
  update: async (id: string, payload: UpdateProductFormPayload): Promise<Product> => {
    const hasFiles =
      payload.thumbnail_file || (payload.image_files && payload.image_files.length > 0);

    if (hasFiles) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        if (value === undefined || value === null) return;

        if (key === 'thumbnail_file' && value instanceof File) {
          formData.append('thumbnail', value);
        } else if (key === 'image_files' && Array.isArray(value)) {
          value.forEach((file) => {
            if (file instanceof File) formData.append('images', file);
          });
        } else if (key === 'images' && Array.isArray(value)) {
          // send existing images string URLs back if possible
          value.forEach((val) => formData.append(`images[]`, String(val)));
        } else if (key === 'tags' && Array.isArray(value)) {
          formData.append(key, value.join(','));
        } else if (key === 'variants' && Array.isArray(value)) {
          // JSON stringify nested variants for multipart/form-data
          formData.append(key, JSON.stringify(value));
        } else if (Array.isArray(value) && key !== 'image_files') {
          value.forEach((val) => formData.append(`${key}[]`, String(val)));
        } else if (key !== 'thumbnail_url') {
          formData.append(key, String(value));
        } else if (key === 'thumbnail_url' && typeof value === 'string') {
          formData.append(key, value);
        }
      });

      const { data } = await http.patch<{ data: Product }>(`/products/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data;
    }

    const dataToSend = { ...payload };
    delete dataToSend.thumbnail_file;
    delete dataToSend.image_files;

    if (Array.isArray(dataToSend.tags)) {
      dataToSend.tags = dataToSend.tags.join(',');
    }

    const { data } = await http.patch<{ data: Product }>(`/products/${id}`, dataToSend);
    return data.data;
  },

  /**
   * Soft-delete a product
   */
  remove: async (id: string): Promise<void> => {
    await http.delete(`/products/${id}`);
  },
};
