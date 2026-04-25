import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { assetsApi } from '../api/assets.api';
import { useToast } from '@repo/shared';
import { type ListAssetsParams } from '@repo/shared';

export const assetKeys = {
  all: ['assets'] as const,
  lists: () => [...assetKeys.all, 'list'] as const,
  list: (params?: ListAssetsParams) => [...assetKeys.lists(), { params }] as const,
};

export const useAssetsQuery = (params?: ListAssetsParams) => {
  return useQuery({
    queryKey: assetKeys.list(params),
    queryFn: () => assetsApi.getAll(params),
  });
};

export const useInfiniteAssetsQuery = (params: ListAssetsParams = {}) => {
  return useInfiniteQuery({
    queryKey: assetKeys.list(params),
    queryFn: ({ pageParam = 1 }) => assetsApi.getAll({ ...params, page: pageParam as number }),
    getNextPageParam: (lastPage) => {
      const data = lastPage.data;
      if (!data) return undefined;
      const totalPages = data.pagination.totalPages;
      return data.pagination.page < totalPages ? data.pagination.page + 1 : undefined;
    },
    initialPageParam: 1,
  });
};

export const useDeleteAsset = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (id: string) => assetsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assetKeys.all });
      success('Asset deleted successfully');
    },
    onError: (err: Error) => {
      toastError(err?.message || 'Failed to delete asset');
    },
  });
};

export const useUploadAsset = (options: { showSuccessToast?: boolean } = {}) => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();
  const showSuccessToast = options.showSuccessToast ?? true;

  return useMutation({
    mutationFn: ({
      file,
      params,
    }: {
      file: File;
      params?: { type?: string; folder?: string; entityId?: string; entityType?: string };
    }) => assetsApi.upload(file, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assetKeys.all });
      if (showSuccessToast) {
        success('Asset uploaded successfully');
      }
    },
    onError: (err: Error) => {
      toastError(err?.message || 'Failed to upload asset');
    },
  });
};
