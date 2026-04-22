import { z } from 'zod';

export const COUNTRIES = [
  { label: 'United Kingdom', value: 'UK' },
  // { label: 'United States', value: 'US' },
  // { label: 'Canada', value: 'CA' },
  // { label: 'Australia', value: 'AU' },
  // { label: 'Germany', value: 'DE' },
  // { label: 'France', value: 'FR' },
  // { label: 'Vietnam', value: 'VN' },
] as const;

export const shippingFeeSchema = z.object({
  country: z.string().min(1, 'Country is required'),
  area: z.string().optional(),
  min_distance: z.coerce.number().min(0).optional().nullable(),
  max_distance: z.coerce.number().min(0).optional().nullable(),
  base_fee: z.coerce.number().min(0, 'Base fee must be at least 0'),
  per_km_fee: z.coerce.number().min(0).optional().nullable(),
  free_above: z.coerce.number().min(0).optional().nullable(),
  cod_enabled: z.boolean(),
  cod_min_order_value: z.coerce.number().min(0).optional().nullable(),
  cod_max_order_value: z.coerce.number().min(0).optional().nullable(),
});

export type ShippingFeeFormValues = z.infer<typeof shippingFeeSchema>;
