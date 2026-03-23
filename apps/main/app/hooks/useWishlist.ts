import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { wishlistApi } from '../api/wishlist.api';
import { type WishItem } from '@repo/shared';

interface WishlistState {
  items: WishItem[];
  isLoading: boolean;
  error: string | null;

  // Actions
  addItem: (product: string | { id: string }, variantId?: string) => Promise<void>;
  removeItem: (product: string | { id: string }, variantId?: string) => Promise<void>;
  toggleItem: (product: string | { id: string }, variantId?: string) => Promise<void>;
  syncWishlist: () => Promise<void>;
  clearWishlist: () => Promise<void>;

  // Helpers
  isInWishlist: (productId: string, variantId?: string) => boolean;
  getItemCount: () => number;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      isLoading: false,
      error: null,

      syncWishlist: async () => {
        if (get().isLoading) return;
        set({ isLoading: true, error: null });
        try {
          const response = await wishlistApi.getWishlist();
          if (response.data) {
            set({ items: response.data.items || [], isLoading: false });
          } else {
            set({ items: [], isLoading: false });
          }
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to sync wishlist';
          set({ error: message, isLoading: false });
        }
      },

      toggleItem: async (product, variantId) => {
        const productId = typeof product === 'string' ? product : product.id;
        set({ isLoading: true, error: null });
        try {
          const response = await wishlistApi.addItem({
            product_id: productId,
            variant_id: variantId,
          });

          if (response.success && response.data) {
            if (response.data.action === 'ADDED' && response.data.wishItem) {
              set({
                items: [response.data.wishItem, ...get().items],
                isLoading: false,
              });
            } else {
              set({
                items: get().items.filter(
                  (item) =>
                    !(item.product_id === productId && item.variant_id === (variantId || null)),
                ),
                isLoading: false,
              });
            }
          } else {
            set({ error: response.message || 'Failed to update wishlist', isLoading: false });
          }
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to update wishlist';
          set({ error: message, isLoading: false });
        }
      },

      addItem: async (product, variantId) => {
        const productId = typeof product === 'string' ? product : product.id;
        const exists = get().isInWishlist(productId, variantId);
        if (!exists) {
          return get().toggleItem(product, variantId);
        }
      },

      removeItem: async (product, variantId) => {
        const productId = typeof product === 'string' ? product : product.id;
        const exists = get().isInWishlist(productId, variantId);
        if (exists) {
          return get().toggleItem(product, variantId);
        }
      },

      clearWishlist: async () => {
        set({ isLoading: true, error: null });
        try {
          await wishlistApi.clearWishlist();
          set({ items: [], isLoading: false });
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to clear wishlist';
          set({ error: message, isLoading: false });
        }
      },

      isInWishlist: (productId, variantId) => {
        return get().items.some(
          (item) => item.product_id === productId && item.variant_id === (variantId || null),
        );
      },

      getItemCount: () => get().items.length,
    }),
    {
      name: 'wishlist-storage',
    },
  ),
);
