export interface ShippingQuoteCartItem {
  quantity: number;
  is_selected?: boolean;
  product: {
    id: string;
    name?: string | null;
    is_physical?: boolean;
    weight?: number | string | null;
    length?: number | string | null;
    width?: number | string | null;
    height?: number | string | null;
    parcel_type?: string | null;
    is_liquid?: boolean;
    is_big_size?: boolean;
    is_flammable?: boolean;
    no_free_shipping?: boolean;
  };
  variant?: {
    id: string;
    weight?: number | string | null;
    length?: number | string | null;
    width?: number | string | null;
    height?: number | string | null;
  } | null;
}

export interface ParcelGroup {
  parcelType: string;
  chargeableWeight: number;
}

export interface MissingShippingItem {
  product_id: string;
  variant_id?: string | null;
  name?: string | null;
  reason: 'MISSING_WEIGHT_OR_DIMENSIONS';
}

export interface ShippingQuoteOption {
  carrier: {
    id: string;
    code: string;
    name: string;
  };
  service: {
    id: string;
    code: string;
    name: string;
    description: string | null;
  };
  total_price: number;
  parcel_rates: {
    parcel_type: string;
    chargeable_weight: number;
    price: number;
  }[];
}

export interface ShippingQuote {
  postcode: string;
  zone: {
    id: string;
    code: string;
    name: string;
    postcode_pattern: string;
  } | null;
  restricted_goods?: {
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
  parcel_groups?: ParcelGroup[];
  missing_shipping_items?: MissingShippingItem[];
  options: ShippingQuoteOption[];
}
