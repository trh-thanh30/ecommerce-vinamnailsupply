import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useAuthStore } from '../(shop)/store/useAuthStore';
import { cartApi, type UpdateCartItemDto } from '../api/cart.api';
import { useToast } from '@repo/shared';
import { type Product } from '@repo/shared';
import { useCartStore } from '@/app/(shop)/store/useCartStore';
import { useLoadingStore } from '../store/useLoadingStore';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  variant_name?: string;
  product_id: string;
  variant_id?: string;
  slug: string;
}

export const useCart = () => {
  const { isAuthenticated, setShowAuthModal } = useAuthStore();
  const {
    selectedItemIds,
    toggleSelectItem: storeToggleSelectItem,
    setSelectedItems,
    clearSelection,
    shippingFee,
    shippingAddress,
  } = useCartStore();

  const toggleSelectItem = (id: string) => {
    storeToggleSelectItem(
      id,
      items.map((i) => i.id),
    );
  };
  const queryClient = useQueryClient();
  const toast = useToast();
  const startLoading = useLoadingStore((state) => state.startLoading);
  const stopLoading = useLoadingStore((state) => state.stopLoading);

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: cartApi.getCart,
    enabled: isAuthenticated,
  });

  const addItemMutation = useMutation({
    mutationFn: cartApi.addItem,
    onMutate: () => {
      startLoading();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Item added to cart');

      // Automatically select new item if a selection already exists
      if (selectedItemIds !== null && data?.id) {
        setSelectedItems([...selectedItemIds, data.id]);
      }
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Failed to add item to cart';
      toast.error(message);
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCartItemDto }) =>
      cartApi.updateItem(id, data),
    // Removed invalidateQueries to prevent buggy backend refetch from overriding optimistic state
  });

  const removeItemMutation = useMutation({
    mutationFn: cartApi.removeItem,
    onMutate: () => {
      startLoading();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.error('Item removed from cart');
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const addItem = async (
    product: Pick<Product, 'id'> & { variant_id?: string },
    quantity: number = 1,
  ) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return false;
    }

    await addItemMutation.mutateAsync({
      product_id: product.id,
      variant_id: product.variant_id,
      quantity,
    });
    return true;
  };

  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const updateQuantity = (id: string, quantity: number) => {
    if (!isAuthenticated) return;

    // Optimistic Update: instantly reflect in UI
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const previousCart = queryClient.getQueryData<any>(['cart']);
    if (previousCart) {
      queryClient.setQueryData(['cart'], {
        ...previousCart,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        items: previousCart.items.map((item: any) =>
          item.id === id ? { ...item, quantity } : item,
        ),
      });
    }

    if (quantity <= 0) {
      removeItemMutation.mutate(id);
      return;
    }

    // Debounce API call to prevent race conditions
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    updateTimeoutRef.current = setTimeout(() => {
      updateItemMutation.mutate({ id, data: { quantity } });
    }, 400);
  };

  const removeItem = (id: string) => {
    if (!isAuthenticated) return;

    // Optimistic Update: instantly remove from UI
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const previousCart = queryClient.getQueryData<any>(['cart']);
    if (previousCart) {
      queryClient.setQueryData(['cart'], {
        ...previousCart,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        items: previousCart.items.filter((item: any) => item.id !== id),
      });
    }

    removeItemMutation.mutate(id);
  };

  // Map backend items to frontend CartItem interface
  const items: CartItem[] = (cart?.items || [])
    .map(
      (item: {
        id: string;
        product_id: string;
        variant_id?: string;
        product: {
          name: string;
          images: string[];
          slug: string;
          sale_price?: number;
          base_price: number;
        };
        variant?: { name: string; price?: number; image_url?: string };
        quantity: number;
      }) => ({
        id: item.id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        name: item.product?.name || 'Unknown',
        price: Number(
          item.variant?.price ?? item.product?.sale_price ?? item.product?.base_price ?? 0,
        ),
        image: item.variant?.image_url || item.product?.images?.[0] || '',
        quantity: item.quantity,
        variant_name: item.variant?.name,
        slug: item.product?.slug || '',
      }),
    )
    .sort((a: CartItem, b: CartItem) => a.id.localeCompare(b.id));

  // Auto-initialize selection if it's null and we have items
  useEffect(() => {
    if (!isLoading && items.length > 0 && selectedItemIds === null) {
      setSelectedItems(items.map((i) => i.id));
    }
  }, [isLoading, items, selectedItemIds, setSelectedItems]);

  const getTotalPrice = () => {
    return items.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getSelectedTotalPrice = () => {
    const selection = selectedItemIds || [];
    return items
      .filter((item) => selection.includes(item.id))
      .reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getItemCount = () => {
    return items.reduce((total, item) => total + item.quantity, 0);
  };

  const getSelectedItemCount = () => {
    const selection = selectedItemIds || [];
    return items.filter((item) => selection.includes(item.id)).length;
  };

  return {
    items,
    selectedItemIds,
    isLoading,
    addItem,
    removeItem,
    updateQuantity,
    getTotalPrice,
    getSelectedTotalPrice,
    getItemCount,
    getSelectedItemCount,
    toggleSelectItem,
    setSelectedItems,
    clearSelection,
    shippingFee,
    shippingAddress,
    isAdding: addItemMutation.isPending,
  };
};
