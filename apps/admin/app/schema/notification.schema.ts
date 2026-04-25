import { z } from 'zod';

const jsonStringSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (!value) return true;

    try {
      const parsed = JSON.parse(value);
      return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
    } catch {
      return false;
    }
  }, 'Metadata must be a valid JSON object');

export const notificationFormSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters'),
    content: z.string().trim().min(5, 'Content must be at least 5 characters'),
    type: z.string().trim().min(3, 'Type must be at least 3 characters'),
    scope: z.enum(['ALL', 'ROLE', 'USER']),
    target_roles: z.array(z.enum(['ADMIN', 'STAFF', 'USER'])).default([]),
    target_user_ids: z.string().default(''),
    scheduled_at: z.string().default(''),
    metadata: jsonStringSchema.default(''),
  })
  .superRefine((value, ctx) => {
    if (value.scope === 'ROLE' && value.target_roles.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Choose at least one role',
        path: ['target_roles'],
      });
    }

    if (value.scope === 'USER') {
      const userIds = value.target_user_ids
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

      if (userIds.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Enter at least one user ID',
          path: ['target_user_ids'],
        });
      }
    }
  });

export type NotificationFormInputValues = z.input<typeof notificationFormSchema>;
export type NotificationFormValues = z.output<typeof notificationFormSchema>;
