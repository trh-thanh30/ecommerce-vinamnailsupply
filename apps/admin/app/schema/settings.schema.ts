import { z } from 'zod';

const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');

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
