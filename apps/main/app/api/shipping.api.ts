import { http } from '@repo/shared';

export interface ShippingQuoteCartItem {
  quantity: number;
  product: {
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
  };
  variant?: {
    id: string;
    weight?: number | null;
    length?: number | null;
    width?: number | null;
    height?: number | null;
  } | null;
}

export interface ShippingQuoteOption {
  carrier: { id: string; code: string; name: string };
  service: { id: string; code: string; name: string; description?: string | null };
  total_price: number;
  parcel_rates: Array<{
    parcel_type: string;
    chargeable_weight: number;
    price: number;
  }>;
}

export interface ShippingQuoteResponse {
  postcode: string;
  zone: { id: string; code: string; name: string; postcode_pattern: string };
  restricted_goods: {
    contains_liquid: boolean;
    contains_flammable: boolean;
  };
  parcel_groups: Array<{ parcelType: string; chargeableWeight: number }>;
  options: ShippingQuoteOption[];
}

export const shippingApi = {
  getQuote: async (payload: { postcode: string; cartItems: ShippingQuoteCartItem[] }) => {
    const response = await http.post<{ data: ShippingQuoteResponse }>('/shipping/quote', payload);
    return response.data.data;
  },
};
