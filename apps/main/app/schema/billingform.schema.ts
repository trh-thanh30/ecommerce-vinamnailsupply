import { z } from 'zod';

/**
 * Schema for checkout form validation - Strict Version
 */
export const checkoutSchema = z
  .object({
    // Billing Details
    billing_address_id: z.string().optional(),
    billing_email: z
      .string()
      .trim()
      .min(1, 'Email is required')
      .email('Please enter a valid email address'),

    billing_company: z.string().trim().optional(),

    billing_first_name: z.string().trim().min(2, 'First name must be at least 2 characters'),

    billing_last_name: z.string().trim().min(2, 'Last name must be at least 2 characters'),

    billing_receiver_name: z.string().trim().optional(),

    billing_country: z.string().min(1, 'Please select a country'),

    billing_address_1: z.string().trim().min(5, 'Please enter a complete street address'),

    billing_address_2: z.string().optional(),

    billing_city: z.string().trim().min(2, 'City name is too short'),

    billing_state: z.string().optional(),

    billing_postcode: z.string().trim().min(4, 'Invalid postcode').max(10, 'Postcode too long'),

    billing_phone: z
      .string()
      .trim()
      .regex(/^[0-9+\s-]{10,15}$/, 'Invalid phone number (min 10 digits)'),

    // Account Logic
    create_account: z.boolean().default(false),
    account_password: z.string().optional(),

    // Shipping Logic
    ship_to_different: z.boolean().default(false),
    shipping_company: z.string().optional(),
    shipping_first_name: z.string().optional(),
    shipping_last_name: z.string().optional(),
    shipping_receiver_name: z.string().optional(),
    shipping_country: z.string().optional(),
    shipping_address_1: z.string().optional(),
    shipping_address_2: z.string().optional(),
    shipping_city: z.string().optional(),
    shipping_state: z.string().optional(),
    shipping_postcode: z.string().optional(),
    shipping_phone: z.string().optional(),

    note: z.string().optional(),
    out_of_stock_action: z
      .enum(['REFUND_AND_SHIP_REMAINDER', 'CONTACT_CUSTOMER'])
      .default('REFUND_AND_SHIP_REMAINDER'),

    // Payment Logic
    payment_method: z.enum(['STRIPE', 'CASH_ON_DELIVERY'], {
      required_error: 'Please select a payment method',
      invalid_type_error: 'Please select a payment method',
    }),
    confirm_order: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    // Validate password if create_account is checked
    if (data.create_account) {
      const pass = data.account_password || '';
      if (pass.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Password must be at least 8 characters',
          path: ['account_password'],
        });
      }
      if (!/[A-Z]/.test(pass) || !/[0-9]/.test(pass)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Password must include uppercase and number',
          path: ['account_password'],
        });
      }
    }

    // Validate shipping fields if ship_to_different is checked
    if (data.ship_to_different) {
      const fields = [
        { key: 'shipping_first_name', label: 'First name', min: 2 },
        { key: 'shipping_last_name', label: 'Last name', min: 2 },
        { key: 'shipping_country', label: 'Country', min: 1 },
        { key: 'shipping_address_1', label: 'Address', min: 5 },
        { key: 'shipping_city', label: 'City', min: 2 },
        { key: 'shipping_postcode', label: 'Postcode', min: 4 },
      ];

      fields.forEach((f) => {
        const val = data[f.key as keyof typeof data] || '';
        if (typeof val === 'string' && val.trim().length < f.min) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${f.label} is too short or missing`,
            path: [f.key],
          });
        }
      });
    }

    if (!data.confirm_order) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please confirm your order details before placing the order',
        path: ['confirm_order'],
      });
    }
  });

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
