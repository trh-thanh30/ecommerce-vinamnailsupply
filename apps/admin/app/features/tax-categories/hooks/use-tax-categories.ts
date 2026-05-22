import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  taxCategoryApi,
  taxCategoryKeys,
  type CreateTaxCategoryPayload,
  type UpdateTaxCategoryPayload,
} from '../api/tax-category.api';

export function useTaxCategories() {
  return useQuery({
    queryKey: taxCategoryKeys.list(),
    queryFn: taxCategoryApi.getAll,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminTaxCategories() {
  return useQuery({
    queryKey: taxCategoryKeys.adminList(),
    queryFn: taxCategoryApi.getAdminAll,
  });
}

export function useTaxProductionAudit() {
  return useQuery({
    queryKey: taxCategoryKeys.audit(),
    queryFn: taxCategoryApi.getProductionAudit,
  });
}

export function useTaxCategory(id: string) {
  return useQuery({
    queryKey: taxCategoryKeys.detail(id),
    queryFn: () => taxCategoryApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateTaxCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTaxCategoryPayload) => taxCategoryApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taxCategoryKeys.list() });
      queryClient.invalidateQueries({ queryKey: taxCategoryKeys.adminList() });
      queryClient.invalidateQueries({ queryKey: taxCategoryKeys.audit() });
    },
  });
}

export function useUpdateTaxCategory(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateTaxCategoryPayload) => taxCategoryApi.update(id, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: taxCategoryKeys.list() });
      queryClient.invalidateQueries({ queryKey: taxCategoryKeys.adminList() });
      queryClient.invalidateQueries({ queryKey: taxCategoryKeys.audit() });
      queryClient.setQueryData(taxCategoryKeys.detail(updated.id), updated);
    },
  });
}
