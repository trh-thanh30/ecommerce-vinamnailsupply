import { z } from 'zod';

export const taxCategorySchema = z.object({
  code: z.string().min(1, 'Code is required').max(40, 'Code must be 40 characters or less'),
  name: z.string().min(1, 'Name is required').max(80, 'Name must be 80 characters or less'),
  description: z.string().max(300, 'Description must be 300 characters or less').optional(),
  rate: z.coerce.number().min(0, 'Rate cannot be negative').max(100, 'Rate cannot exceed 100'),
  is_active: z.boolean(),
  is_default: z.boolean(),
});

export type TaxCategoryFormValues = z.infer<typeof taxCategorySchema>;
