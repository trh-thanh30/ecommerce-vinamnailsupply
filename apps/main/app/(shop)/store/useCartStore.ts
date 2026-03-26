import { create } from 'zustand';

export interface ShippingAddress {
  country: string;
  area?: string;
  distance?: number;
}

interface CartState {
  selectedItemIds: string[];
  shippingFee: number;
  shippingAddress: ShippingAddress | null;
  toggleSelectItem: (id: string) => void;
  setSelectedItems: (ids: string[]) => void;
  clearSelection: () => void;
  setShippingInfo: (fee: number, address: ShippingAddress) => void;
}

export const useCartStore = create<CartState>((set) => ({
  selectedItemIds: [],
  shippingFee: 0,
  shippingAddress: null,
  toggleSelectItem: (id) =>
    set((state) => ({
      selectedItemIds: state.selectedItemIds.includes(id)
        ? state.selectedItemIds.filter((itemId) => itemId !== id)
        : [...state.selectedItemIds, id],
    })),
  setSelectedItems: (ids) => set({ selectedItemIds: ids }),
  clearSelection: () => set({ selectedItemIds: [] }),
  setShippingInfo: (fee, address) => set({ shippingFee: fee, shippingAddress: address }),
}));
