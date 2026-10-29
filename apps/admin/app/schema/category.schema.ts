import { z } from 'zod';

export const categorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().optional(),
  image_url: z.string().url('Image URL must be a valid URL').optional().or(z.literal('')),
  banner_url: z.string().url('Banner URL must be a valid URL').optional().or(z.literal('')),
  parent_id: z.string().uuid('Invalid parent ID').optional().nullable(),
  child_ids: z.array(z.string().uuid()).optional(),
  is_active: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;
