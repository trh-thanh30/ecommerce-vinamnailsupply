import { z } from 'zod';

const fileSchema = z.custom<File>((val) => {
  if (typeof window === 'undefined') return true;
  return val instanceof File;
}, 'Must be a File');

export const productSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  category_id: z.string().min(1, 'Category is required'),
  brand_id: z.string().min(1, 'Brand is required'),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  description: z.string().optional(),
  short_desc: z.string().optional(),
  base_price: z.number().min(0, 'Price must be at least 0'),
  sale_price: z.number().min(0).optional(),
  cost_price: z.number().min(0).optional(),
  weight: z.number().min(0).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'DRAFT']),
  is_featured: z.boolean(),
  is_tracking: z.boolean().optional(),
  min_quantity: z.number().min(0).optional(),
  quantity: z.number().min(0).optional(),
  tags: z.union([z.array(z.string()), z.string()]).optional(),
  thumbnail_url: z.union([z.string(), fileSchema]).optional(),
  thumbnail_file: fileSchema.optional(),
  images: z.union([z.array(z.string()), z.array(fileSchema)]).optional(),
  image_files: z.array(fileSchema).optional(),
  tag_items: z.array(z.object({ value: z.string() })).optional(),
});

export type ProductFormValues = z.infer<typeof productSchema>;
