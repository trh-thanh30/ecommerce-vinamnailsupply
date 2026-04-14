import { http, type PaginatedResponse, type ApiResponse } from '@repo/shared';
import { type Asset, type ListAssetsParams } from '@repo/shared';

export const mediaApi = {
  getAssetsThumbnail: async (params?: ListAssetsParams) => {
    const response = await http.get<ApiResponse<PaginatedResponse<Asset>>>('/assets/thumbnail', {
      params,
    });
    return response.data.data;
  },

  /**
   * Upload a file and receive asset metadata
   */
  uploadFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    // We don't include headers here as axios/http handles FormData boundary automatically
    const response = await http.post<ApiResponse<Asset>>('/assets/upload', formData);
    return response.data.data;
  },
};
