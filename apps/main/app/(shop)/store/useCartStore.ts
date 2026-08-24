import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { reconcileSelectionAfterCartItemAdded } from './cart-selection';

export interface ShippingAddress {
  country: string;
  area?: string;
  postcode?: string;
  serviceName?: string;
  carrierName?: string;
  distance?: number;
}

interface CartState {
  selectedItemIds: string[] | null; // null means 'not yet initialized/first visit'
  shippingFee: number;
  shippingAddress: ShippingAddress | null;
  toggleSelectItem: (id: string, allIds?: string[]) => void;
  setSelectedItems: (ids: string[]) => void;
  reconcileSelectionAfterItemAdded: (id: string, currentItemIds: string[]) => void;
  clearSelection: () => void;
  setShippingInfo: (fee: number, address: ShippingAddress) => void;
  clearShippingInfo: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      selectedItemIds: null, // Start with null to detect first-time entry
      shippingFee: 0,
      shippingAddress: null,
      toggleSelectItem: (id, allIds) =>
        set((state) => {
          // If null (start state), we treat it as "everything is currently selected"
          // So toggling one means "select everything EXCEPT this one"
          if (state.selectedItemIds === null && allIds) {
            return {
              selectedItemIds: allIds.filter((itemId) => itemId !== id),
              shippingFee: 0,
              shippingAddress: null,
            };
          }

          const currentIds = state.selectedItemIds || [];
          const newIds = currentIds.includes(id)
            ? currentIds.filter((itemId) => itemId !== id)
            : [...currentIds, id];
          return { selectedItemIds: newIds, shippingFee: 0, shippingAddress: null };
        }),
      setSelectedItems: (ids) =>
        set({ selectedItemIds: [...new Set(ids)], shippingFee: 0, shippingAddress: null }),
      reconcileSelectionAfterItemAdded: (id, currentItemIds) =>
        set((state) => ({
          selectedItemIds: reconcileSelectionAfterCartItemAdded(
            state.selectedItemIds,
            currentItemIds,
            id,
          ),
          shippingFee: 0,
          shippingAddress: null,
        })),
      clearSelection: () => set({ selectedItemIds: [], shippingFee: 0, shippingAddress: null }),
      setShippingInfo: (fee, address) => set({ shippingFee: fee, shippingAddress: address }),
      clearShippingInfo: () => set({ shippingFee: 0, shippingAddress: null }),
    }),
    {
      name: 'cart-selection-storage',
    },
  ),
);
