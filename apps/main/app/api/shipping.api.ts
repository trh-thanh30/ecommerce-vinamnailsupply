import { http } from '@repo/shared';

export interface ShippingSetting {
  id: string;
  name: string;
  free_shipping_enabled: boolean;
  free_shipping_min_order_value: number | string;
  is_default: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ShippingQuoteCartItem {
  quantity: number;
  is_selected?: boolean;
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
    no_free_shipping?: boolean;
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
  free_shipping?: {
    enabled: boolean;
    min_order_value: number;
    eligible: boolean;
    applied: boolean;
    remaining_amount: number;
    has_excluded_items: boolean;
  };
  parcel_groups: Array<{ parcelType: string; chargeableWeight: number }>;
  options: ShippingQuoteOption[];
}

export const shippingApi = {
  getSetting: async () => {
    const response = await http.get<{ data: ShippingSetting }>('/shipping-settings/default');
    return response.data.data;
  },

  getQuote: async (payload: {
    postcode: string;
    subtotal?: number;
    cartItems: ShippingQuoteCartItem[];
  }) => {
    const response = await http.post<{ data: ShippingQuoteResponse }>('/shipping/quote', payload);
    return response.data.data;
  },
};
