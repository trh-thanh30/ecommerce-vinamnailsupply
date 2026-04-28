export interface ShippingQuoteCartItem {
  quantity: number;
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
    is_flammable?: boolean;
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
