import { http, type PaginatedResponse, type ApiResponse } from '@repo/shared';
import { type Asset, type ListAssetsParams } from '@repo/shared';

export const mediaApi = {
  getAssetsThumbnail: async (params?: ListAssetsParams) => {
    const response = await http.get<ApiResponse<PaginatedResponse<Asset>>>('/assets/thumbnail', {
      params,
    });
    return response.data.data;
  },
};
