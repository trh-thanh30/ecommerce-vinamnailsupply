import { z } from 'zod';

export const wholesaleApplicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name is too long'),
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address').max(160),
  phone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .regex(/^[0-9+\s-]{10,15}$/, 'Invalid phone number'),
  postcode: z
    .string()
    .trim()
    .min(3, 'Postcode must be at least 3 characters')
    .max(12, 'Postcode is too long'),
  address: z
    .string()
    .trim()
    .min(5, 'Address must be at least 5 characters')
    .max(255, 'Address is too long'),
  salonName: z
    .string()
    .trim()
    .min(2, 'Business name must be at least 2 characters')
    .max(160, 'Business name is too long'),
  message: z
    .string()
    .trim()
    .max(1000, 'Message is too long')
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export type WholesaleApplicationFormData = z.infer<typeof wholesaleApplicationSchema>;
