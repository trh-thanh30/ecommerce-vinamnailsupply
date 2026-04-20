import { z } from 'zod';

const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');
const optionalText = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

export const adminProfileSchema = z.object({
  full_name: optionalText,
  username: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters')
    .max(80, 'Username is too long'),
  email: z.string().trim().email('Enter a valid email address').max(160, 'Email is too long'),
  phone: optionalText,
});

export const adminChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm the password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: "Passwords don't match",
  });

export type AdminChangePasswordFormValues = z.infer<typeof adminChangePasswordSchema>;
export type AdminProfileFormValues = z.infer<typeof adminProfileSchema>;
