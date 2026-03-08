import { z } from 'zod';

export const brandSchema = z.object({
  name: z.string().min(1, 'Brand name is required'),
  slug: z.string().optional().or(z.literal('')),
  description: z.string().optional().or(z.literal('')),
  logo_url: z.string().url('Invalid logo URL').optional().or(z.literal('')),
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

export type BrandFormData = z.infer<typeof brandSchema>;
