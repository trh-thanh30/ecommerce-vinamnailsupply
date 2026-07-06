import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  productImportApi,
  productImportKeys,
  type ProductImportColumnMapping,
  type ProductImportCommitPayload,
  type ProductImportSession,
  type ProductImportUpdateItemPayload,
  type ProductImportUpdateCategoryMappingPayload,
  type ProductImportUpdateSelectionPayload,
} from '../api/product-import.api';
import { productKeys } from '../../products/api/product.api';
import { inventoryKeys } from '../../inventory/api/inventory.api';

export function useProductImportSession(id?: string) {
  return useQuery<ProductImportSession, ApiError>({
    queryKey: id ? productImportKeys.session(id) : productImportKeys.all,
    queryFn: () => productImportApi.getSession(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'queued' || status === 'processing' || status === 'committing'
        ? 500
        : false;
    },
  });
}

export function useCreateProductImportSession() {
  const queryClient = useQueryClient();
  return useMutation<ProductImportSession, ApiError, File>({
    mutationFn: productImportApi.createSession,
    onSuccess: (session) => {
      queryClient.setQueryData(productImportKeys.session(session.id), session);
    },
  });
}

export function useUpdateProductImportMapping(id: string) {
  const queryClient = useQueryClient();
  return useMutation<ProductImportSession, ApiError, ProductImportColumnMapping>({
    mutationFn: (mapping) => productImportApi.updateMapping(id, mapping),
    onSuccess: (session) => {
      queryClient.setQueryData(productImportKeys.session(session.id), session);
    },
  });
}

export function useUpdateProductImportItem(id: string) {
  const queryClient = useQueryClient();
  return useMutation<
    ProductImportSession,
    ApiError,
    { itemKey: string } & ProductImportUpdateItemPayload
  >({
    mutationFn: ({ itemKey, ...payload }) => productImportApi.updateItem(id, itemKey, payload),
    onSuccess: (session) => {
      queryClient.setQueryData(productImportKeys.session(session.id), session);
    },
  });
}

export function useUpdateProductImportSelection(id: string) {
  const queryClient = useQueryClient();
  return useMutation<ProductImportSession, ApiError, ProductImportUpdateSelectionPayload>({
    mutationFn: (payload) => productImportApi.updateSelection(id, payload),
    onSuccess: (session) => {
      queryClient.setQueryData(productImportKeys.session(session.id), session);
    },
  });
}

export function useUpdateProductImportCategoryMapping(id: string) {
  const queryClient = useQueryClient();
  return useMutation<ProductImportSession, ApiError, ProductImportUpdateCategoryMappingPayload>({
    mutationFn: (payload) => productImportApi.updateCategoryMapping(id, payload),
    onSuccess: (session) => {
      queryClient.setQueryData(productImportKeys.session(session.id), session);
    },
  });
}

export function useCommitProductImport(id: string) {
  const queryClient = useQueryClient();
  return useMutation<ProductImportSession, ApiError, ProductImportCommitPayload>({
    mutationFn: (payload) => productImportApi.commit(id, payload),
    onSuccess: (session) => {
      queryClient.setQueryData(productImportKeys.session(session.id), session);
      queryClient.invalidateQueries({ queryKey: productKeys.lists() });
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
    },
  });
}

export function useCancelProductImport(id: string) {
  const queryClient = useQueryClient();
  return useMutation<ProductImportSession, ApiError>({
    mutationFn: () => productImportApi.cancel(id),
    onSuccess: (session) => {
      queryClient.setQueryData(productImportKeys.session(session.id), session);
    },
  });
}
