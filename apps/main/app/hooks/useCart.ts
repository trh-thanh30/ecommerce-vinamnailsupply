import { useCartStore } from '@/app/(shop)/store/useCartStore';
import { isSilentAuthError, useToast, type Product, type TaxCategory } from '@repo/shared';
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';
import { cartApi, type UpdateCartItemDto } from '../api/cart.api';
import { useLoadingStore } from '../store/useLoadingStore';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  line_subtotal: number;
  line_discount_amount: number;
  line_total: number;
  applied_discount?: {
    coupon_id: string;
    code: string;
    name: string;
    min_quantity: number;
    discount_value: number;
    max_discount: number | null;
    discount_amount: number;
    eligible_quantity: number;
    quantity_tiers?: Array<{
      min_quantity: number;
      discount_value: number;
      max_discount: number | null;
    }>;
    next_tier?: {
      min_quantity: number;
      discount_value: number;
      max_discount: number | null;
    } | null;
    allow_coupon_stacking?: boolean;
    allow_loyalty_stacking?: boolean;
  } | null;
  image: string;
  quantity: number;
  available_quantity?: number;
  variant_name?: string;
  product_id: string;
  category_id?: string;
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
    is_big_size?: boolean;
    is_flammable?: boolean;
    no_free_shipping?: boolean;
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
    category_id?: string;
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
    is_big_size?: boolean;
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
  line_subtotal?: number;
  line_discount_amount?: number;
  line_total?: number;
  applied_discount?: CartItem['applied_discount'];
}

interface RawCart {
  items: RawCartItem[];
  summary?: {
    subtotal: number;
    discount_amount: number;
    total: number;
  };
}

type DiscountQuantityChangeContext = {
  item: CartItem;
  nextQuantity: number;
  nextTier?: NonNullable<CartItem['applied_discount']>['next_tier'];
};

type DiscountQuantityChangeResult =
  | boolean
  | {
      targetEligibleQuantity: number;
    };

type UseCartOptions = {
  confirmDiscountQuantityChange?: (
    context: DiscountQuantityChangeContext,
  ) => Promise<DiscountQuantityChangeResult> | DiscountQuantityChangeResult;
};

export const useCart = (options?: UseCartOptions) => {
  const {
    selectedItemIds,
    toggleSelectItem: storeToggleSelectItem,
    setSelectedItems,
    reconcileSelectionAfterItemAdded,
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
  const activeCartRemovals = useIsMutating({ mutationKey: ['cart', 'remove-item'] });

  const {
    data: cart,
    isLoading,
    isFetching,
  } = useQuery({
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
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      clearShippingInfo();
      toast.success('Item added to cart');

      if (data?.id) {
        reconcileSelectionAfterItemAdded(
          data.id,
          items.map((item) => item.id),
        );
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
    mutationKey: ['cart', 'remove-item'],
    mutationFn: cartApi.removeItem,
    onMutate: () => {
      startLoading();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      clearShippingInfo();
      toast.error('Item removed from cart');
    },
    onSettled: () => {
      stopLoading();
    },
  });

  const isRefreshingEmptyCart = isFetching && (cart?.items?.length ?? 0) === 0;
  const isCartLoading = isLoading || (isRefreshingEmptyCart && activeCartRemovals === 0);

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

  const isItemAdding = (productId: string, variantId?: string) =>
    addItemMutation.isPending &&
    addItemMutation.variables?.product_id === productId &&
    (addItemMutation.variables.variant_id ?? null) === (variantId ?? null);

  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const updateQuantity = async (id: string, quantity: number) => {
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

    let nextQuantity =
      maxQuantity !== undefined && quantity > 0 ? Math.min(quantity, maxQuantity) : quantity;

    if (currentItem?.applied_discount && nextQuantity > 0) {
      const nextEligibleQuantity =
        currentItem.applied_discount.eligible_quantity - currentItem.quantity + nextQuantity;
      const matchesQuantityTier = (
        currentItem.applied_discount.quantity_tiers ?? [
          {
            min_quantity: currentItem.applied_discount.min_quantity,
            discount_value: currentItem.applied_discount.discount_value,
            max_discount: currentItem.applied_discount.max_discount,
          },
        ]
      ).some((tier) => tier.min_quantity === nextEligibleQuantity);

      const confirmResult = !matchesQuantityTier
        ? ((await options?.confirmDiscountQuantityChange?.({
            item: currentItem,
            nextQuantity,
            nextTier: currentItem.applied_discount.next_tier,
          })) ?? true)
        : true;

      if (!confirmResult) {
        return;
      }

      if (typeof confirmResult === 'object') {
        const quantityDelta =
          confirmResult.targetEligibleQuantity - currentItem.applied_discount.eligible_quantity;
        nextQuantity = currentItem.quantity + quantityDelta;

        if (maxQuantity !== undefined) {
          nextQuantity = Math.min(nextQuantity, maxQuantity);
        }
      }
    }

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
          category_id: item.product?.category_id,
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
          line_subtotal:
            item.line_subtotal ??
            Number(
              item.variant?.display_price ??
                item.product?.display_price ??
                item.variant?.price ??
                item.product?.sale_price ??
                item.product?.base_price ??
                0,
            ) * item.quantity,
          line_discount_amount: item.line_discount_amount ?? 0,
          line_total:
            item.line_total ??
            Number(
              item.variant?.display_price ??
                item.product?.display_price ??
                item.variant?.price ??
                item.product?.sale_price ??
                item.product?.base_price ??
                0,
            ) * item.quantity,
          applied_discount: item.applied_discount ?? null,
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
            is_big_size: item.product?.is_big_size,
            is_flammable: item.product?.is_flammable,
            no_free_shipping: item.product?.no_free_shipping,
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
    if (!isCartLoading && items.length > 0 && selectedItemIds === null) {
      setSelectedItems(items.map((i) => i.id));
    }
  }, [isCartLoading, items, selectedItemIds, setSelectedItems]);

  const getTotalPrice = () => {
    return Number(
      (cart as RawCart | undefined)?.summary?.total ??
        items.reduce((total, item) => total + item.line_total, 0),
    );
  };

  const getSubtotalPrice = () => {
    return Number(
      (cart as RawCart | undefined)?.summary?.subtotal ??
        items.reduce((total, item) => total + item.line_subtotal, 0),
    );
  };

  const getDiscountAmount = () => {
    return Number(
      (cart as RawCart | undefined)?.summary?.discount_amount ??
        items.reduce((total, item) => total + item.line_discount_amount, 0),
    );
  };

  const getSelectedTotalPrice = () => {
    const selection = selectedItemIds ?? items.map((item) => item.id);
    return items
      .filter((item) => selection.includes(item.id))
      .reduce((total, item) => total + item.line_total, 0);
  };

  const getSelectedSubtotalPrice = () => {
    const selection = selectedItemIds ?? items.map((item) => item.id);
    return items
      .filter((item) => selection.includes(item.id))
      .reduce((total, item) => total + item.line_subtotal, 0);
  };

  const getSelectedDiscountAmount = () => {
    const selection = selectedItemIds ?? items.map((item) => item.id);
    return items
      .filter((item) => selection.includes(item.id))
      .reduce((total, item) => total + item.line_discount_amount, 0);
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
    isLoading: isCartLoading,
    addItem,
    removeItem,
    updateQuantity,
    getTotalPrice,
    getSubtotalPrice,
    getDiscountAmount,
    getSelectedTotalPrice,
    getSelectedSubtotalPrice,
    getSelectedDiscountAmount,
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
    isItemAdding,
  };
};
