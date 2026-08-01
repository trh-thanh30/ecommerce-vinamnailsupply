export interface ShippingZone {
  id: string;
  name: string;
  code: string;
  country: string;
  postcode_pattern: string;
  is_active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface CodPostcode {
  id: string;
  postcode_pattern: string;
  display_name: string | null;
  is_active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface ShippingCarrier {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
  services?: ShippingService[];
}

export interface ShippingService {
  id: string;
  carrier_id: string;
  name: string;
  code: string;
  description: string | null;
  supports_liquid: boolean;
  supports_flammable: boolean;
  is_active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
  carrier?: ShippingCarrier;
}

export interface ShippingRate {
  id: string;
  zone_id: string;
  service_id: string;
  parcel_type: string;
  weight_from: number | string;
  weight_to: number | string;
  price: number | string;
  is_active: boolean;
  created_at: string | Date;
  updated_at: string | Date;
  zone?: ShippingZone;
  service?: ShippingService;
}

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

export type CreateShippingSettingPayload = Pick<
  ShippingSetting,
  | 'name'
  | 'free_shipping_enabled'
  | 'free_shipping_min_order_value'
  | 'regular_shipping_enabled'
  | 'regular_shipping_fee'
  | 'regular_free_shipping_min_order_value'
  | 'combine_regular_fee_with_measured'
  | 'liquid_shipping_enabled'
  | 'liquid_shipping_fee_per_package'
  | 'liquid_units_per_package'
  | 'is_default'
>;

export type UpdateShippingSettingPayload = Partial<CreateShippingSettingPayload>;

export type CreateShippingZonePayload = Omit<ShippingZone, 'id' | 'created_at' | 'updated_at'>;
export type UpdateShippingZonePayload = Partial<CreateShippingZonePayload>;

export type CreateCodPostcodePayload = Pick<
  CodPostcode,
  'postcode_pattern' | 'display_name' | 'is_active'
>;
export type UpdateCodPostcodePayload = Partial<CreateCodPostcodePayload>;

export type CreateShippingCarrierPayload = Omit<
  ShippingCarrier,
  'id' | 'created_at' | 'updated_at' | 'services'
>;
export type UpdateShippingCarrierPayload = Partial<CreateShippingCarrierPayload>;

export type CreateShippingServicePayload = Omit<
  ShippingService,
  'id' | 'created_at' | 'updated_at' | 'carrier'
>;
export type UpdateShippingServicePayload = Partial<CreateShippingServicePayload>;

export type CreateShippingRatePayload = Omit<
  ShippingRate,
  'id' | 'created_at' | 'updated_at' | 'zone' | 'service'
>;
export type UpdateShippingRatePayload = Partial<CreateShippingRatePayload>;
