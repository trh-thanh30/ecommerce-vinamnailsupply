import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { wishlistApi } from '../api/wishlist.api';
import { type WishItem } from '@repo/shared';

export const useWishlist = () => {
  const queryClient = useQueryClient();

  const {
    data: wishlistData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => {
      const response = await wishlistApi.getWishlist();
      return response.data || { items: [] as WishItem[] };
    },
  });

  const items = wishlistData?.items || [];

  const toggleMutation = useMutation({
    mutationFn: async ({ productId, variantId }: { productId: string; variantId?: string }) => {
      const response = await wishlistApi.addItem({
        product_id: productId,
        variant_id: variantId,
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const clearMutation = useMutation({
    mutationFn: () => wishlistApi.clearWishlist(),
    onSuccess: () => {
      queryClient.setQueryData(['wishlist'], { items: [] });
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const isInWishlist = (productId: string, variantId?: string) => {
    return items.some(
      (item) => item.product_id === productId && item.variant_id === (variantId || null),
    );
  };

  const addItem = async (product: string | { id: string }, variantId?: string) => {
    const productId = typeof product === 'string' ? product : product.id;
    if (!isInWishlist(productId, variantId)) {
      await toggleMutation.mutateAsync({ productId, variantId });
    }
  };

  const removeItem = async (product: string | { id: string }, variantId?: string) => {
    const productId = typeof product === 'string' ? product : product.id;
    if (isInWishlist(productId, variantId)) {
      await toggleMutation.mutateAsync({ productId, variantId });
    }
  };

  const toggleItem = async (product: string | { id: string }, variantId?: string) => {
    const productId = typeof product === 'string' ? product : product.id;
    await toggleMutation.mutateAsync({ productId, variantId });
  };

  const syncWishlist = async () => {
    await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
  };

  const clearWishlist = async () => {
    await clearMutation.mutateAsync();
  };

  const getItemCount = () => items.length;

  return {
    items,
    isLoading: isLoading || toggleMutation.isPending || clearMutation.isPending,
    error: (error as Error)?.message || null,
    addItem,
    removeItem,
    toggleItem,
    syncWishlist,
    clearWishlist,
    isInWishlist,
    getItemCount,
  };
};
