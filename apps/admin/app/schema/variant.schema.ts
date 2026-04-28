import { z } from 'zod';

export const variantSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(1, 'Variant name is required'),
    sku: z.string().optional(), // optional — backend auto-generates if empty
    barcode: z.string().optional(),
    price: z.number().min(0, 'Price must be at least 0'),
    wholesale_price: z.number().min(0).optional(),
    cost_price: z.number().min(0).optional(),
    weight: z.number().min(0).optional(),
    length: z.number().min(0).optional(),
    width: z.number().min(0).optional(),
    height: z.number().min(0).optional(),
    // options are optional — empty name/value rows are stripped before submit
    options: z
      .array(
        z.object({
          name: z.string(),
          value: z.string(),
        }),
      )
      .optional(),
    image_url: z.string().optional(),
    is_active: z.boolean(),
    quantity: z.number().min(0).optional(),
    min_quantity: z.number().min(0).optional(),
    is_tracking: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.wholesale_price !== undefined &&
      data.wholesale_price !== null &&
      data.wholesale_price >= data.price
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Wholesale price must be lower than price',
        path: ['wholesale_price'],
      });
    }

    if (data.is_tracking) {
      if (data.quantity === undefined || data.quantity === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Stock quantity is required when tracking is enabled',
          path: ['quantity'],
        });
      }
      if (data.min_quantity === undefined || data.min_quantity === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Low stock threshold is required when tracking is enabled',
          path: ['min_quantity'],
        });
      }
    }
  });

export type VariantFormValues = z.infer<typeof variantSchema>;
