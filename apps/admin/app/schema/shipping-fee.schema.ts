import { z } from 'zod';

const code = z
  .string()
  .trim()
  .min(1, 'Code is required')
  .transform((value) => value.toUpperCase());
const requiredText = (message: string) => z.string().trim().min(1, message);
const requiredNumber = (message: string) =>
  z.preprocess(
    (value) => {
      if (value === '' || value === null || value === undefined) return undefined;
      return Number(value);
    },
    z.number({ required_error: message, invalid_type_error: message }).min(0, message),
  );

export const PARCEL_TYPES = [
  { value: 'LETTER', label: 'Letter' },
  { value: 'LARGE_LETTER', label: 'Large Letter' },
  { value: 'SMALL_PARCEL', label: 'Small Parcel' },
] as const;

export const shippingZoneSchema = z.object({
  name: requiredText('Zone name is required'),
  code,
  country: code.default('UK'),
  postcode_pattern: code,
  is_active: z.boolean().default(true),
});

export const shippingCarrierSchema = z.object({
  name: requiredText('Carrier name is required'),
  code,
  is_active: z.boolean().default(true),
});

export const shippingServiceSchema = z.object({
  carrier_id: requiredText('Carrier is required'),
  name: requiredText('Service name is required'),
  code,
  description: z.string().trim().nullable().optional(),
  supports_liquid: z.boolean().default(true),
  supports_flammable: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

export const shippingRateSchema = z
  .object({
    zone_id: requiredText('Zone is required'),
    service_id: requiredText('Service is required'),
    parcel_type: requiredText('Parcel type is required'),
    weight_from: requiredNumber('Weight from must be at least 0'),
    weight_to: requiredNumber('Weight to must be at least 0'),
    price: requiredNumber('Price must be at least 0'),
    is_active: z.boolean().default(true),
  })
  .refine((value) => value.weight_to >= value.weight_from, {
    message: 'Weight to must be greater than or equal to weight from',
    path: ['weight_to'],
  });

export type ShippingZoneFormInput = z.input<typeof shippingZoneSchema>;
export type ShippingZoneFormValues = z.output<typeof shippingZoneSchema>;
export type ShippingCarrierFormInput = z.input<typeof shippingCarrierSchema>;
export type ShippingCarrierFormValues = z.output<typeof shippingCarrierSchema>;
export type ShippingServiceFormInput = z.input<typeof shippingServiceSchema>;
export type ShippingServiceFormValues = z.output<typeof shippingServiceSchema>;
export type ShippingRateFormInput = z.input<typeof shippingRateSchema>;
export type ShippingRateFormValues = z.output<typeof shippingRateSchema>;
