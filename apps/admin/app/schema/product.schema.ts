import { variantSchema } from '@/app/schema/variant.schema';
import { MAX_PRODUCT_IMAGES } from '@repo/shared';
import { z } from 'zod';

const fileSchema = z.custom<File>((val) => {
  if (typeof window === 'undefined') return true;
  return val instanceof File;
}, 'Must be a File');

export const productSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    category_id: z.string().min(1, 'Category is required'),
    tax_category_id: z.string().min(1, 'Tax category is required'),
    brand_id: z.string().nullable().optional(),
    sku: z.string().optional(),
    barcode: z.string().optional(),
    description: z.string().optional(),
    short_desc: z.string().optional(),
    base_price: z.number().min(0, 'Price must be at least 0'),
    sale_price: z.number().min(0).optional(),
    wholesale_price: z.number().min(0).optional(),
    cost_price: z.number().min(0).optional(),
    weight: z.number().min(0).optional(),
    is_physical: z.boolean().optional(),
    length: z.number().min(0).optional(),
    width: z.number().min(0).optional(),
    height: z.number().min(0).optional(),
    parcel_type: z.enum(['LETTER', 'LARGE_LETTER', 'SMALL_PARCEL']).optional(),
    is_liquid: z.boolean().optional(),
    is_big_size: z.boolean().optional(),
    is_flammable: z.boolean().optional(),
    no_free_shipping: z.boolean().optional(),
    status: z.enum(['ACTIVE', 'INACTIVE', 'DRAFT']),
    is_featured: z.boolean(),
    is_tracking: z.boolean().optional(),
    min_quantity: z.number().min(0).optional(),
    quantity: z.number().min(0).optional(),
    tags: z.union([z.array(z.string()), z.string()]).optional(),
    thumbnail_file: fileSchema.optional(),
    images: z
      .union([
        z.array(z.string()).max(MAX_PRODUCT_IMAGES),
        z.array(fileSchema).max(MAX_PRODUCT_IMAGES),
      ])
      .optional(),
    image_files: z.array(fileSchema).max(MAX_PRODUCT_IMAGES).optional(),
    tag_items: z.array(z.object({ value: z.string() })).optional(),
    variants: z.array(variantSchema).optional(),
  })
  .superRefine((data, ctx) => {
    if ((data.images?.length ?? 0) + (data.image_files?.length ?? 0) > MAX_PRODUCT_IMAGES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `A product can have up to ${MAX_PRODUCT_IMAGES} images`,
        path: ['image_files'],
      });
    }

    if (
      data.wholesale_price !== undefined &&
      data.wholesale_price !== null &&
      data.wholesale_price >= data.base_price
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Wholesale price must be lower than base price',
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

    if (data.is_physical !== false && (data.is_liquid || data.is_flammable || data.is_big_size)) {
      const hasWeight = Number(data.weight ?? 0) > 0;
      const hasDimensions =
        Number(data.length ?? 0) > 0 && Number(data.width ?? 0) > 0 && Number(data.height ?? 0) > 0;

      if (!hasWeight && !hasDimensions) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Liquid, flammable, or big size products require weight or full dimensions',
          path: ['weight'],
        });
      }
    }
  });

export type ProductFormValues = z.infer<typeof productSchema>;
