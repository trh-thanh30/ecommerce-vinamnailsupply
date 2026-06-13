import { ApiError } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  categoryImportApi,
  categoryImportKeys,
  type CategoryImportColumnMapping,
  type CategoryImportCommitPayload,
  type CategoryImportSession,
} from '../api/category-import.api';

export function useCategoryImportSession(id?: string) {
  return useQuery<CategoryImportSession, ApiError>({
    queryKey: id ? categoryImportKeys.session(id) : categoryImportKeys.all,
    queryFn: () => categoryImportApi.getSession(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'queued' || status === 'processing' || status === 'committing'
        ? 500
        : false;
    },
  });
}

export function useCreateCategoryImportSession() {
  const queryClient = useQueryClient();
  return useMutation<CategoryImportSession, ApiError, File>({
    mutationFn: categoryImportApi.createSession,
    onSuccess: (session) => {
      queryClient.setQueryData(categoryImportKeys.session(session.id), session);
    },
  });
}

export function useUpdateCategoryImportMapping(id: string) {
  const queryClient = useQueryClient();
  return useMutation<CategoryImportSession, ApiError, CategoryImportColumnMapping>({
    mutationFn: (mapping) => categoryImportApi.updateMapping(id, mapping),
    onSuccess: (session) => {
      queryClient.setQueryData(categoryImportKeys.session(session.id), session);
    },
  });
}

export function useUpdateCategoryImportSelection(id: string) {
  const queryClient = useQueryClient();
  return useMutation<CategoryImportSession, ApiError, string[]>({
    mutationFn: (selectedItemKeys) => categoryImportApi.updateSelection(id, selectedItemKeys),
    onSuccess: (session) => {
      queryClient.setQueryData(categoryImportKeys.session(session.id), session);
    },
  });
}

export function useCommitCategoryImport(id: string) {
  const queryClient = useQueryClient();
  return useMutation<CategoryImportSession, ApiError, CategoryImportCommitPayload>({
    mutationFn: (payload) => categoryImportApi.commit(id, payload),
    onSuccess: (session) => {
      queryClient.setQueryData(categoryImportKeys.session(session.id), session);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useCancelCategoryImport(id: string) {
  const queryClient = useQueryClient();
  return useMutation<CategoryImportSession, ApiError, void>({
    mutationFn: () => categoryImportApi.cancel(id),
    onSuccess: (session) => {
      queryClient.setQueryData(categoryImportKeys.session(session.id), session);
    },
  });
}
