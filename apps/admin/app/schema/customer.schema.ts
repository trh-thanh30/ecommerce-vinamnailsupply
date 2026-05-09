import { z } from 'zod';

const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');
const optionalTrimmedString = z.string().trim().optional();
const optionalEmailString = z
  .string()
  .trim()
  .refine((value) => value === '' || z.string().email().safeParse(value).success, {
    message: 'Invalid email address',
  })
  .transform((value) => value || undefined)
  .optional();

const optionalMinLengthString = (min: number, message: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || value.length >= min, {
      message,
    })
    .transform((value) => value || undefined)
    .optional();

export const customerInfoSchema = z.object({
  email: z.string().email('Invalid email address'),
  username: z.string().min(3, 'Username must be at least 3 characters'),
  full_name: z.string().min(2, 'Full name must be at least 2 characters'),
  phone: z.string().min(10, 'Phone must be at least 10 characters'),
  avatar_url: z.string().optional(),
  customer_tier: z.enum(['MEMBER', 'WHOLESALE']),
  loyalty_enabled: z.boolean().optional(),
});

export const customerUpdateSchema = z.object({
  email: optionalEmailString,
  username: optionalMinLengthString(3, 'Username must be at least 3 characters'),
  full_name: optionalMinLengthString(2, 'Full name must be at least 2 characters'),
  phone: optionalMinLengthString(10, 'Phone must be at least 10 characters'),
  avatar_url: optionalTrimmedString,
  customer_tier: z.enum(['MEMBER', 'WHOLESALE']).optional(),
  loyalty_enabled: z.boolean().optional(),
});

export const customerPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm the password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export const customerCreateSchema = customerInfoSchema
  .extend({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm the password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export type CustomerInfoFormValues = z.infer<typeof customerInfoSchema>;
export type CustomerUpdateFormValues = z.infer<typeof customerUpdateSchema>;
export type CustomerPasswordFormValues = z.infer<typeof customerPasswordSchema>;
export type CustomerCreateFormValues = z.infer<typeof customerCreateSchema>;
