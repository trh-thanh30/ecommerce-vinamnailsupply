import { type UpdateProductVariantPayload } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryKeys } from '../../inventory/api/inventory.api';
import { variantApi, variantKeys } from '../api/variant.api';

/**
 * Hook to fetch all variants for a product
 */
export function useVariants(productId: string) {
  return useQuery({
    queryKey: variantKeys.list(productId),
    queryFn: () => variantApi.getByProductId(productId),
    enabled: !!productId,
  });
}

/**
 * Hook to fetch a single variant by ID
 */
export function useVariant(id: string) {
  return useQuery({
    queryKey: variantKeys.detail(id),
    queryFn: () => variantApi.getById(id),
    enabled: !!id,
  });
}

/**
 * Hook to create a new variant
 */
export function useCreateVariant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: variantApi.create,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: variantKeys.lists() });
      queryClient.invalidateQueries({ queryKey: variantKeys.list(variables.product_id) });
    },
  });
}

/**
 * Hook to update an existing variant
 */
export function useUpdateVariant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateProductVariantPayload }) =>
      variantApi.update(id, payload),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: variantKeys.all });
      queryClient.invalidateQueries({ queryKey: variantKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: inventoryKeys.all });
      if (data.product_id) {
        queryClient.invalidateQueries({ queryKey: variantKeys.list(data.product_id) });
      }
    },
  });
}

/**
 * Hook to remove a variant
 */
export function useRemoveVariant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => variantApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: variantKeys.all });
    },
  });
}
