import { z } from 'zod';

export const productSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  category_id: z.string().min(1, 'Category is required'),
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
  tags: z.array(z.string()).optional(),
  thumbnail_url: z.string().optional(),
  images: z.array(z.string()).optional(),
});

export type ProductFormValues = z.infer<typeof productSchema>;
