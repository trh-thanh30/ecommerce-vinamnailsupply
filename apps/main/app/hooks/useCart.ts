import { useCartStore } from '@/app/(shop)/store/useCartStore';
import { isSilentAuthError, useToast, type Product, type TaxCategory } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';
import { cartApi, type UpdateCartItemDto } from '../api/cart.api';
import { useLoadingStore } from '../store/useLoadingStore';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  available_quantity?: number;
  variant_name?: string;
  product_id: string;
  variant_id?: string;
  slug: string;
  tax_category?: TaxCategory | null;
  shipping_product: {
    id: string;
    name?: string | null;
    is_physical?: boolean;
    weight?: number | null;
    length?: number | null;
    width?: number | null;
    height?: number | null;
    parcel_type?: string | null;
    is_liquid?: boolean;
    is_flammable?: boolean;
    no_free_shipping?: boolean;
    tax_category?: TaxCategory | null;
  };
  shipping_variant?: {
    id: string;
    weight?: number | null;
    length?: number | null;
    width?: number | null;
    height?: number | null;
  } | null;
}

interface RawCartItem {
  id: string;
  product_id: string;
  variant_id?: string;
  product: {
    name: string;
    images: string[];
    slug: string;
    sale_price?: number;
    base_price: number;
    display_price?: number;
    is_physical?: boolean;
    weight?: number | null;
    length?: number | null;
    width?: number | null;
    height?: number | null;
    parcel_type?: string | null;
    is_liquid?: boolean;
    is_flammable?: boolean;
    no_free_shipping?: boolean;
    tax_category?: TaxCategory | null;
  };
  variant?: {
    id: string;
    name: string;
    price?: number;
    display_price?: number;
    image_url?: string;
    weight?: number | null;
    length?: number | null;
    width?: number | null;
    height?: number | null;
  };
  quantity: number;
  available_quantity?: number;
}

export const useCart = () => {
  const {
    selectedItemIds,
    toggleSelectItem: storeToggleSelectItem,
    setSelectedItems,
    clearSelection,
    shippingFee,
    shippingAddress,
    clearShippingInfo,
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
    // Enable for everyone. Backend handles guest/user identity.
    enabled: true,
  });

  const addItemMutation = useMutation({
    mutationFn: cartApi.addItem,
    onMutate: () => {
      startLoading();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      clearShippingInfo();
      toast.success('Item added to cart');

      if (selectedItemIds !== null && data?.id) {
        setSelectedItems([...selectedItemIds, data.id]);
      }
    },
    onError: (error: unknown) => {
      if (isSilentAuthError(error)) {
        return;
      }

      const message = error instanceof Error ? error.message : 'Failed to add item to cart';
      toast.error(message);
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateCartItemDto;
      previousCart?: { items: RawCartItem[] };
    }) => cartApi.updateItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      clearShippingInfo();
    },
    onError: (error: unknown, variables) => {
      if (variables.previousCart) {
        queryClient.setQueryData(['cart'], variables.previousCart);
      }

      if (isSilentAuthError(error)) {
        return;
      }

      const message = error instanceof Error ? error.message : 'Failed to update cart item';
      toast.error(message);
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: cartApi.removeItem,
    onMutate: () => {
      startLoading();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      clearShippingInfo();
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
    await addItemMutation.mutateAsync({
      product_id: product.id,
      variant_id: product.variant_id,
      quantity,
    });
    return true;
  };

  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const updateQuantity = (id: string, quantity: number) => {
    const currentItem = items.find((item) => item.id === id);
    const maxQuantity = currentItem?.available_quantity;

    if (
      currentItem &&
      maxQuantity !== undefined &&
      quantity > currentItem.quantity &&
      currentItem.quantity >= maxQuantity
    ) {
      toast.error(`Only ${maxQuantity} item(s) available in stock`);
      return;
    }

    const nextQuantity =
      maxQuantity !== undefined && quantity > 0 ? Math.min(quantity, maxQuantity) : quantity;

    const previousCart = queryClient.getQueryData<{ items: RawCartItem[] }>(['cart']);
    if (previousCart) {
      queryClient.setQueryData(['cart'], {
        ...previousCart,
        items: previousCart.items.map((item) =>
          item.id === id ? { ...item, quantity: nextQuantity } : item,
        ),
      });
    }

    if (nextQuantity <= 0) {
      removeItemMutation.mutate(id);
      return;
    }

    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    updateTimeoutRef.current = setTimeout(() => {
      updateItemMutation.mutate({
        id,
        data: { quantity: nextQuantity },
        previousCart,
      });
    }, 400);
  };

  const removeItem = (id: string) => {
    const previousCart = queryClient.getQueryData<{ items: RawCartItem[] }>(['cart']);
    if (previousCart) {
      queryClient.setQueryData(['cart'], {
        ...previousCart,
        items: previousCart.items.filter((item) => item.id !== id),
      });
    }

    removeItemMutation.mutate(id);
  };

  const items: CartItem[] = useMemo(
    () =>
      (cart?.items || [])
        .map((item: RawCartItem) => ({
          id: item.id,
          product_id: item.product_id,
          variant_id: item.variant_id,
          name: item.product?.name || 'Unknown',
          price: Number(
            item.variant?.display_price ??
              item.product?.display_price ??
              item.variant?.price ??
              item.product?.sale_price ??
              item.product?.base_price ??
              0,
          ),
          image: item.variant?.image_url || item.product?.images?.[0] || '',
          quantity: item.quantity,
          available_quantity: item.available_quantity,
          variant_name: item.variant?.name,
          slug: item.product?.slug || '',
          tax_category: item.product?.tax_category ?? null,
          shipping_product: {
            id: item.product_id,
            name: item.product?.name,
            is_physical: item.product?.is_physical,
            weight: item.product?.weight ?? null,
            length: item.product?.length ?? null,
            width: item.product?.width ?? null,
            height: item.product?.height ?? null,
            parcel_type: item.product?.parcel_type ?? null,
            is_liquid: item.product?.is_liquid,
            is_flammable: item.product?.is_flammable,
            no_free_shipping: item.product?.no_free_shipping,
            tax_category: item.product?.tax_category ?? null,
          },
          shipping_variant: item.variant_id
            ? {
                id: item.variant_id,
                weight: item.variant?.weight ?? null,
                length: item.variant?.length ?? null,
                width: item.variant?.width ?? null,
                height: item.variant?.height ?? null,
              }
            : null,
        }))
        .sort((a: CartItem, b: CartItem) => a.id.localeCompare(b.id)),
    [cart?.items],
  );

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

  const getSelectedShippingQuoteItems = () => {
    const selection = selectedItemIds || [];
    return items
      .filter((item) => selection.includes(item.id))
      .map((item) => ({
        quantity: item.quantity,
        is_selected: true,
        product: item.shipping_product,
        variant: item.shipping_variant,
      }));
  };

  const getShippingQuoteItems = () => {
    const selection = selectedItemIds ?? items.map((item) => item.id);

    return items.map((item) => ({
      quantity: item.quantity,
      is_selected: selection.includes(item.id),
      product: item.shipping_product,
      variant: item.shipping_variant,
    }));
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
    getSelectedShippingQuoteItems,
    getShippingQuoteItems,
    toggleSelectItem,
    setSelectedItems,
    clearSelection,
    shippingFee,
    shippingAddress,
    isAdding: addItemMutation.isPending,
  };
};
