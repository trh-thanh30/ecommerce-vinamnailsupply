import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { taxCategoryApi, taxCategoryKeys } from '../api/tax-category.api';

export function useTaxCategories() {
  return useQuery({
    queryKey: taxCategoryKeys.list(),
    queryFn: taxCategoryApi.getAll,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateTaxCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: taxCategoryApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: taxCategoryKeys.list() });
    },
  });
}
