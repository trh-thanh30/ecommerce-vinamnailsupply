import { z } from 'zod';

/**
 * Schema for checkout form validation
 */
export const checkoutSchema = z
  .object({
    // Billing Details
    billing_email: z.string().min(1, 'Email is required').email('Invalid email address'),
    billing_first_name: z.string().min(1, 'First name is required'),
    billing_last_name: z.string().min(1, 'Last name is required'),
    billing_company: z.string().optional(),
    billing_country: z.string().min(1, 'Please select a country'),
    billing_address_1: z.string().min(1, 'Address is required'),
    billing_address_2: z.string().optional(),
    billing_city: z.string().min(1, 'City is required'),
    billing_state: z.string().optional(),
    billing_postcode: z.string().min(1, 'Postcode is required'),
    billing_phone: z.string().min(1, 'Phone number is required'),

    // Account Logic
    create_account: z.boolean().default(false),
    account_password: z.string().optional(),

    // Shipping Logic
    ship_to_different: z.boolean().default(false),
    shipping_first_name: z.string().optional(),
    shipping_last_name: z.string().optional(),
    shipping_company: z.string().optional(),
    shipping_country: z.string().optional(),
    shipping_address_1: z.string().optional(),
    shipping_address_2: z.string().optional(),
    shipping_city: z.string().optional(),
    shipping_state: z.string().optional(),
    shipping_postcode: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    // Validate password if create_account is checked
    if (data.create_account) {
      if (!data.account_password || data.account_password.length < 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Password must be at least 6 characters',
          path: ['account_password'],
        });
      }
    }

    // Validate shipping fields if ship_to_different is checked
    if (data.ship_to_different) {
      const requiredShippingFields = [
        'shipping_first_name',
        'shipping_last_name',
        'shipping_country',
        'shipping_address_1',
        'shipping_city',
        'shipping_postcode',
      ];

      requiredShippingFields.forEach((field) => {
        const val = (data as any)[field];
        if (!val || val.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Required field',
            path: [field],
          });
        }
      });
    }
  });

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
