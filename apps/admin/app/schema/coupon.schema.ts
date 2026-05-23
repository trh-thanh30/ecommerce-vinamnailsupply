import { z } from 'zod';

const quantityTierSchema = z.object({
  min_quantity: z.coerce.number().int().min(1, 'Exact quantity must be at least 1'),
  discount_value: z.coerce
    .number()
    .min(0, 'Discount must be at least 0')
    .max(100, 'Discount cannot exceed 100%'),
  max_discount: z.coerce.number().nullable().optional(),
});

export const couponSchema = z
  .object({
    code: z.string().min(3, 'Code must be at least 3 characters'),
    name: z.string().min(3, 'Name must be at least 3 characters'),
    type: z.enum(['PERCENTAGE', 'FIXED', 'FREE_SHIP']),
    rule_type: z.enum(['FLAT', 'QUANTITY_TIER']),
    target: z.enum(['ALL', 'PRODUCT', 'CATEGORY']),
    discount_value: z.coerce.number().min(0, 'Discount value must be at least 0'),
    max_discount: z.coerce.number().nullable().optional(),
    min_order_value: z.coerce.number().nullable().optional(),
    usage_limit: z.coerce.number().nullable().optional(),
    per_user_limit: z.coerce.number().min(1, 'Per user limit must be at least 1'),
    is_active: z.boolean(),
    start_at: z.string().nullable().optional(),
    end_at: z.string().nullable().optional(),
    allow_coupon_stacking: z.boolean(),
    allow_loyalty_stacking: z.boolean(),
    product_ids: z.array(z.string()),
    category_ids: z.array(z.string()),
    quantity_tiers: z.array(quantityTierSchema),
  })
  .superRefine((data, ctx) => {
    if (data.rule_type !== 'QUANTITY_TIER') {
      return;
    }

    if (data.type !== 'PERCENTAGE') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['type'],
        message: 'Quantity tiers currently support percentage coupons only',
      });
    }

    if (data.target !== 'PRODUCT') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['target'],
        message: 'Quantity tiers must target specific products',
      });
    }

    if (data.product_ids.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['product_ids'],
        message: 'Select at least one product for quantity tiers',
      });
    }

    if (data.quantity_tiers.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['quantity_tiers'],
        message: 'Add at least one quantity tier',
      });
    }

    const quantities = new Set<number>();
    data.quantity_tiers.forEach((tier, index) => {
      if (quantities.has(tier.min_quantity)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['quantity_tiers', index, 'min_quantity'],
          message: 'Exact quantity must be unique',
        });
      }

      quantities.add(tier.min_quantity);
    });
  });

export type CouponFormValues = z.infer<typeof couponSchema>;
