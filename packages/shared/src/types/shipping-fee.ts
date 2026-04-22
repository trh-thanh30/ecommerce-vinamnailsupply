export interface ShippingFee {
  id: string;
  country: string;
  area: string | null;
  min_distance: number | null;
  max_distance: number | null;
  base_fee: number | string;
  per_km_fee: number | string | null;
  free_above: number | string | null;
  cod_enabled: boolean;
  cod_min_order_value: number | string | null;
  cod_max_order_value: number | string | null;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CreateShippingFeePayload {
  country: string;
  area?: string | null;
  min_distance?: number | null;
  max_distance?: number | null;
  base_fee: number;
  per_km_fee?: number | null;
  free_above?: number | null;
  cod_enabled?: boolean;
  cod_min_order_value?: number | null;
  cod_max_order_value?: number | null;
}

export interface UpdateShippingFeePayload extends Partial<CreateShippingFeePayload> {}

export interface ShippingFeeQueryParams {
  country?: string;
  area?: string;
}

export interface ShippingFeeCalcParams {
  country?: string;
  area?: string;
  distance?: number;
  orderValue?: number;
}
