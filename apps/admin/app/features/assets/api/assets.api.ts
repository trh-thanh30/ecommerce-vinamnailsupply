import {
  http,
  type Asset,
  type ListAssetsParams,
  type ApiResponse,
  type PaginatedResponse,
} from '@repo/shared';

export const assetsApi = {
  /**
   * List all assets
   */
  getAll: async (params?: ListAssetsParams): Promise<ApiResponse<PaginatedResponse<Asset>>> => {
    const { data } = await http.get<ApiResponse<PaginatedResponse<Asset>>>('/assets', {
      params,
    });
    return data;
  },

  /**
   * Delete an asset
   */
  remove: async (id: string): Promise<void> => {
    await http.delete(`/assets/${id}`);
  },

  /**
   * Upload an asset
   */
  upload: async (
    file: File,
    params: { type?: string; folder?: string; entityId?: string; entityType?: string } = {},
  ): Promise<ApiResponse<Asset>> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await http.post<ApiResponse<Asset>>('/assets/upload', formData, {
      params,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return data;
  },
};
