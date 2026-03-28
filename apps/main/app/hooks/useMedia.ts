import { useQuery } from '@tanstack/react-query';
import { mediaApi } from '../api/media.api';
import { type ListAssetsParams } from '@repo/shared';

export const useMedia = (params?: ListAssetsParams) => {
  return useQuery({
    queryKey: ['media', params],
    queryFn: () => mediaApi.getAssetsThumbnail(params),
  });
};
