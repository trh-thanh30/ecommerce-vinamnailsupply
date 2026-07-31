import { http } from '@repo/shared';

export interface ShippingSetting {
  id: string;
  name: string;
  free_shipping_enabled: boolean;
  free_shipping_min_order_value: number | string;
  regular_shipping_enabled: boolean;
  regular_shipping_fee: number | string;
  regular_free_shipping_min_order_value: number | string;
  combine_regular_fee_with_measured: boolean;
  liquid_shipping_enabled: boolean;
  liquid_shipping_fee_per_package: number | string;
  liquid_units_per_package: number;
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
    is_big_size?: boolean;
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

export interface MissingShippingItem {
  product_id: string;
  variant_id?: string | null;
  name?: string | null;
  reason: 'MISSING_WEIGHT_OR_DIMENSIONS';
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
    regular_shipping_enabled?: boolean;
    regular_shipping_fee?: number;
    combine_regular_fee_with_measured?: boolean;
    eligible: boolean;
    applied: boolean;
    remaining_amount: number;
    has_excluded_items: boolean;
  };
  liquid_shipping?: {
    enabled: boolean;
    units_per_package: number;
    fee_per_package: number;
    total_quantity: number;
    package_count: number;
    total_fee: number;
  };
  parcel_groups: Array<{ parcelType: string; chargeableWeight: number }>;
  missing_shipping_items?: MissingShippingItem[];
  options: ShippingQuoteOption[];
}

export interface AvailableCodPostcode {
  postcode_pattern: string;
  display_name: string | null;
}

export const shippingApi = {
  getAvailableCodPostcodes: async (): Promise<AvailableCodPostcode[]> => {
    const response = await http.get<{ data: AvailableCodPostcode[] }>(
      '/shipping/cod-postcodes/available',
    );
    return response.data.data;
  },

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
