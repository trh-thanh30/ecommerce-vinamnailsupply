import { isSilentAuthError, useToast, type WishItem } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { wishlistApi } from '../api/wishlist.api';
import { useLoadingStore } from '../store/useLoadingStore';

export const useWishlist = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const startLoading = useLoadingStore((state) => state.startLoading);
  const stopLoading = useLoadingStore((state) => state.stopLoading);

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
    onMutate: () => startLoading(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
    onError: (error) => {
      if (isSilentAuthError(error)) {
        return;
      }

      toast.error(error.message || 'Action failed');
    },
    onSettled: () => stopLoading(),
  });

  const removeAllMutation = useMutation({
    mutationFn: () => wishlistApi.removeAll(),
    onMutate: () => startLoading(),
    onSuccess: () => {
      queryClient.setQueryData(['wishlist'], { items: [] });
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
    onSettled: () => stopLoading(),
  });

  const isInWishlist = (productId: string, variantId?: string) => {
    return items.some(
      (item) => item.product_id === productId && item.variant_id === (variantId || null),
    );
  };

  const isItemPending = (productId: string, variantId?: string) =>
    toggleMutation.isPending &&
    toggleMutation.variables?.productId === productId &&
    (toggleMutation.variables.variantId ?? null) === (variantId ?? null);

  const addItem = async (product: string | { id: string }, variantId?: string) => {
    const productId = typeof product === 'string' ? product : product.id;
    if (!isInWishlist(productId, variantId)) {
      await toggleMutation.mutateAsync({ productId, variantId });
      toast.success('Item added to wishlist');
    }
  };

  const removeItem = async (product: string | { id: string }, variantId?: string) => {
    const productId = typeof product === 'string' ? product : product.id;
    if (isInWishlist(productId, variantId)) {
      await toggleMutation.mutateAsync({ productId, variantId });
      toast.error('Item removed from wishlist');
    }
  };

  const toggleItem = async (product: string | { id: string }, variantId?: string) => {
    const productId = typeof product === 'string' ? product : product.id;
    const isCurrentlyInWishlist = isInWishlist(productId, variantId);
    await toggleMutation.mutateAsync({ productId, variantId });
    if (isCurrentlyInWishlist) {
      toast.error('Item removed from wishlist');
    } else {
      toast.success('Item added to wishlist');
    }
  };

  const syncWishlist = async () => {
    await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
  };

  const removeAll = async () => {
    await removeAllMutation.mutateAsync();
  };

  const getItemCount = () => items.length;

  return {
    items,
    isLoading: isLoading || removeAllMutation.isPending,
    error: (error as Error)?.message || null,
    addItem,
    removeItem,
    toggleItem,
    syncWishlist,
    removeAll,
    isInWishlist,
    isItemPending,
    getItemCount,
  };
};
