import { z } from 'zod';

export const addressSchema = z.object({
  email: z.string().trim().email('Invalid email address').optional(),
  company: z.string().trim().optional(),
  first_name: z.string().trim().min(2, 'First name must be at least 2 characters'),
  last_name: z.string().trim().min(2, 'Last name must be at least 2 characters'),
  receiver_name: z.string().trim().optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{10,15}$/, 'Invalid phone number (min 10 digits)'),
  address_line1: z.string().trim().min(5, 'Please enter a complete street address'),
  address_line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City name is too short'),
  state: z.string().trim().optional(),
  postal_code: z.string().trim().min(4, 'Invalid postcode').max(10, 'Postcode too long'),
  country: z.string().min(1, 'Please select a country'),
  note: z.string().trim().optional(),
  is_default: z.boolean().optional(),
});

export type AddressFormData = z.infer<typeof addressSchema>;
