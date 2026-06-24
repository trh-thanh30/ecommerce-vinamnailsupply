import { z } from 'zod';

const textField = (message: string) => z.string().trim().min(1, message);

export const quickCreateCustomerSchema = z.object({
  full_name: textField('Full name is required').max(160, 'Full name is too long'),
  email: z
    .string()
    .trim()
    .max(160, 'Email is too long')
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone is too short')
    .max(32, 'Phone is too long')
    .regex(/^[0-9+()\-\s.]+$/, 'Phone can only contain numbers and phone symbols')
    .optional()
    .or(z.literal('')),
  customer_tier: z.enum(['MEMBER', 'WHOLESALE']),
  address: textField('Address line 1 is required').max(255, 'Address line 1 is too long'),
  address_line2: z.string().trim().max(255, 'Address line 2 is too long').optional(),
  city: textField('City is required').max(120, 'City is too long'),
  postcode: textField('Postcode is required')
    .min(3, 'Postcode is too short')
    .max(20, 'Postcode is too long'),
  state: z.string().trim().max(120, 'State is too long').optional(),
  country: textField('Country is required').max(120, 'Country is too long'),
  shipping_address: z.string().trim().max(500, 'Shipping details are too long').optional(),
});

export const editCustomerContactSchema = z.object({
  full_name: textField('Customer name is required').max(160, 'Customer name is too long'),
  email: z
    .string()
    .trim()
    .max(160, 'Email is too long')
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone is too short')
    .max(32, 'Phone is too long')
    .regex(/^[0-9+()\-\s.]+$/, 'Phone can only contain numbers and phone symbols')
    .optional()
    .or(z.literal('')),
  update_profile: z.boolean(),
});

const structuredPaymentSchema = z.object({
  type: z.enum(['CASH', 'CARD', 'BANK_TRANSFER', 'CASH_ON_DELIVERY', 'MIXED']),
  allocations: z
    .array(
      z.object({
        method: z.enum(['CASH', 'CARD', 'BANK_TRANSFER']),
        amount: z.coerce.number().positive(),
      }),
    )
    .max(3)
    .optional(),
});

export const createAdminOrderSchema = z
  .object({
    invoice_number: z
      .string()
      .trim()
      .max(50, 'Invoice number is too long')
      .refine(
        (value) => !value || /^[A-Z0-9][A-Z0-9/_-]*$/i.test(value),
        'Invoice number may only contain letters, numbers, hyphens, underscores, and slashes',
      )
      .optional(),
    seller_name: z.string().trim().max(100, 'Seller name is too long').optional().or(z.literal('')),
    seller_phone: z
      .string()
      .trim()
      .max(40, 'Seller phone is too long')
      .optional()
      .or(z.literal('')),
    customer_id: z.string().min(1, 'Please select a customer'),
    receiver_name: z.string().trim().min(1, 'Receiver name is required'),
    email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
    receiver_phone: z.string().trim().optional().or(z.literal('')),
    shipping_address: z.string().trim().min(1, 'Shipping address is required'),
    zip_code: z.string().trim().min(1, 'Postcode is required'),
    address_line1: z.string().trim().min(1, 'Address line 1 is required'),
    city: z.string().trim().min(1, 'City is required'),
    country: z.string().trim().min(1, 'Country is required'),
    postal_code: z.string().trim().min(1, 'Postal code is required'),
    discount_amount: z.coerce.number().min(0),
    shipping_fee: z.coerce.number().min(0),
    payment: structuredPaymentSchema,
    items: z
      .array(
        z.object({
          product_id: z.string().min(1),
          quantity: z.coerce.number().min(1),
          unit_price: z.coerce.number().min(0),
        }),
      )
      .min(1, 'Please add at least one product'),
  })
  .superRefine((value, context) => {
    if (value.payment.type !== 'MIXED') return;

    const allocations = value.payment.allocations ?? [];
    const uniqueMethods = new Set(allocations.map((allocation) => allocation.method));
    const subtotal = value.items.reduce(
      (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
      0,
    );
    const grandTotal = Math.max(
      0,
      Math.round((subtotal - Number(value.discount_amount) + Number(value.shipping_fee)) * 100) /
        100,
    );
    const allocated =
      allocations.reduce((sum, allocation) => sum + Math.round(allocation.amount * 100), 0) / 100;

    if (allocations.length < 2) {
      context.addIssue({
        code: 'custom',
        path: ['payment', 'allocations'],
        message: 'Mixed payment requires at least two payment methods',
      });
    }

    if (uniqueMethods.size !== allocations.length) {
      context.addIssue({
        code: 'custom',
        path: ['payment', 'allocations'],
        message: 'Mixed payment methods must not be duplicated',
      });
    }

    if (Math.round(allocated * 100) !== Math.round(grandTotal * 100)) {
      context.addIssue({
        code: 'custom',
        path: ['payment', 'allocations'],
        message: 'Mixed payment allocations must equal the order total',
      });
    }
  });
