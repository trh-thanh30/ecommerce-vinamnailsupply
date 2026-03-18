import { z } from 'zod';

export const couponSchema = z.object({
  code: z.string().min(3, 'Code must be at least 3 characters'),
  name: z.string().min(3, 'Name must be at least 3 characters'),
  type: z.enum(['PERCENTAGE', 'FIXED', 'FREE_SHIP']),
  target: z.enum(['ALL', 'PRODUCT', 'CATEGORY']),
  discount_value: z.coerce.number().min(0, 'Discount value must be at least 0'),
  max_discount: z.coerce.number().nullable().optional(),
  min_order_value: z.coerce.number().nullable().optional(),
  usage_limit: z.coerce.number().nullable().optional(),
  per_user_limit: z.coerce.number().min(1, 'Per user limit must be at least 1'),
  is_active: z.boolean(), // ← remove .default(true) here
  start_at: z.string().nullable().optional(),
  end_at: z.string().nullable().optional(),
  product_ids: z.array(z.string()),
  category_ids: z.array(z.string()),
});

export type CouponFormValues = z.infer<typeof couponSchema>;
