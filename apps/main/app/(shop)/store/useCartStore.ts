import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ShippingAddress {
  country: string;
  area?: string;
  distance?: number;
}

interface CartState {
  selectedItemIds: string[] | null; // null means 'not yet initialized/first visit'
  shippingFee: number;
  shippingAddress: ShippingAddress | null;
  toggleSelectItem: (id: string) => void;
  setSelectedItems: (ids: string[]) => void;
  clearSelection: () => void;
  setShippingInfo: (fee: number, address: ShippingAddress) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      selectedItemIds: null, // Start with null to detect first-time entry
      shippingFee: 0,
      shippingAddress: null,
      toggleSelectItem: (id) =>
        set((state) => {
          const currentIds = state.selectedItemIds || [];
          const newIds = currentIds.includes(id)
            ? currentIds.filter((itemId) => itemId !== id)
            : [...currentIds, id];
          return { selectedItemIds: newIds };
        }),
      setSelectedItems: (ids) => set({ selectedItemIds: ids }),
      clearSelection: () => set({ selectedItemIds: [] }),
      setShippingInfo: (fee, address) => set({ shippingFee: fee, shippingAddress: address }),
    }),
    {
      name: 'cart-selection-storage',
    },
  ),
);
