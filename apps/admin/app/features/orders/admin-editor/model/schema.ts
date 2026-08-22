import { z } from 'zod';

const textField = (message: string) => z.string().trim().min(1, message);
const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).optional().or(z.literal(''));

export const adminOrderEditReasonSchema = z
  .string()
  .trim()
  .min(3, 'Please explain why this order is being changed')
  .max(500, 'Edit reason must be 500 characters or fewer');

export const adminOrderEditSchema = z.object({
  edit_reason: adminOrderEditReasonSchema,
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  discount_amount: z.coerce.number().min(0, 'Discount cannot be negative'),
  shipping_fee: z.coerce.number().min(0, 'Shipping fee cannot be negative'),
  note: z.string().max(2000, 'Order note must be 2,000 characters or fewer'),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        quantity: z.coerce.number().min(1, 'Quantity must be at least 1'),
        unit_price: z.coerce.number().min(0, 'Unit price cannot be negative'),
        line_note: z.string().max(500, 'Line note must be 500 characters or fewer'),
      }),
    )
    .min(1, 'Please keep at least one product line')
    .optional(),
});

export const buildQuickCreateCustomerSchema = ({ requireAddress }: { requireAddress: boolean }) =>
  z
    .object({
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
      address: optionalText(255, 'Address line 1 is too long'),
      address_line2: optionalText(255, 'Address line 2 is too long'),
      city: optionalText(120, 'City is too long'),
      postcode: z.string().trim().max(20, 'Postcode is too long').optional().or(z.literal('')),
      state: optionalText(120, 'State is too long'),
      country: optionalText(120, 'Country is too long'),
      shipping_address: optionalText(500, 'Shipping details are too long'),
    })
    .superRefine((value, context) => {
      const hasAddressCore = Boolean(
        value.address?.trim() || value.city?.trim() || value.postcode?.trim(),
      );
      const addressFields = [
        ['address', value.address, 'Address line 1 is required'],
        ['city', value.city, 'City is required'],
        ['postcode', value.postcode, 'Postcode is required'],
        ['country', value.country, 'Country is required'],
      ] as const;
      const shouldValidateAddress = requireAddress || hasAddressCore;

      if (!shouldValidateAddress) return;

      addressFields.forEach(([path, fieldValue, message]) => {
        if (!fieldValue?.trim()) {
          context.addIssue({ code: 'custom', path: [path], message });
        }
      });

      if (value.postcode?.trim() && value.postcode.trim().length < 3) {
        context.addIssue({
          code: 'custom',
          path: ['postcode'],
          message: 'Postcode is too short',
        });
      }
    });

export const quickCreateCustomerSchema = buildQuickCreateCustomerSchema({
  requireAddress: true,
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
  type: z.enum(['CASH', 'CARD', 'BANK_TRANSFER', 'STRIPE', 'CASH_ON_DELIVERY', 'MIXED']),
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
    created_at: z
      .string()
      .trim()
      .optional()
      .or(z.literal(''))
      .refine((value) => !value || !Number.isNaN(Date.parse(value)), 'Invalid create date'),
    fulfillment_method: z.enum(['SHIPPING', 'PICKUP']),
    customer_id: z.string().optional().or(z.literal('')),
    address_id: z.string().optional().or(z.literal('')),
    save_address: z.boolean(),
    receiver_name: z.string().trim().optional().or(z.literal('')),
    email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
    receiver_phone: z.string().trim().optional().or(z.literal('')),
    shipping_address: z.string().trim().optional().or(z.literal('')),
    zip_code: z.string().trim().optional().or(z.literal('')),
    address_line1: z.string().trim().optional().or(z.literal('')),
    city: z.string().trim().optional().or(z.literal('')),
    country: z.string().trim().optional().or(z.literal('')),
    postal_code: z.string().trim().optional().or(z.literal('')),
    discount_amount: z.coerce.number().min(0),
    shipping_fee: z.coerce.number().min(0),
    payment: structuredPaymentSchema,
    items: z
      .array(
        z.object({
          product_id: z.string().min(1),
          quantity: z.coerce.number().min(1),
          unit_price: z.coerce.number().min(0),
          line_note: z
            .string()
            .trim()
            .max(500, 'Line note must be 500 characters or fewer')
            .optional()
            .or(z.literal('')),
        }),
      )
      .min(1, 'Please add at least one product'),
  })
  .superRefine((value, context) => {
    const expectedInvoicePrefix =
      value.fulfillment_method === 'PICKUP' && value.payment.type === 'CASH' ? 'INV' : 'ORD';

    if (
      value.invoice_number?.trim() &&
      !value.invoice_number.trim().toUpperCase().startsWith(expectedInvoicePrefix)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['invoice_number'],
        message: `Invoice number must start with ${expectedInvoicePrefix} for this order`,
      });
    }

    if (value.fulfillment_method === 'SHIPPING') {
      const requiredFields = [
        ['customer_id', value.customer_id, 'Please select a customer'],
        ['receiver_name', value.receiver_name, 'Receiver name is required'],
        ['shipping_address', value.shipping_address, 'Shipping address is required'],
        ['zip_code', value.zip_code, 'Postcode is required'],
        ['address_line1', value.address_line1, 'Address line 1 is required'],
        ['city', value.city, 'City is required'],
        ['country', value.country, 'Country is required'],
        ['postal_code', value.postal_code, 'Postal code is required'],
      ] as const;

      requiredFields.forEach(([path, fieldValue, message]) => {
        if (!fieldValue?.trim()) {
          context.addIssue({ code: 'custom', path: [path], message });
        }
      });
    }

    if (value.fulfillment_method === 'PICKUP' && value.save_address && !value.address_id) {
      const requiredAddressFields = [
        ['address_line1', value.address_line1, 'Address line 1 is required'],
        ['city', value.city, 'City is required'],
        ['country', value.country, 'Country is required'],
        ['postal_code', value.postal_code, 'Postal code is required'],
      ] as const;

      requiredAddressFields.forEach(([path, fieldValue, message]) => {
        if (!fieldValue?.trim()) {
          context.addIssue({ code: 'custom', path: [path], message });
        }
      });
    }

    if (value.fulfillment_method === 'PICKUP' && value.payment.type === 'CASH_ON_DELIVERY') {
      context.addIssue({
        code: 'custom',
        path: ['payment', 'type'],
        message: 'Cash on delivery is not available for in-store pickup',
      });
    }

    if (value.payment.type !== 'MIXED') return;

    const allocations = value.payment.allocations ?? [];
    const uniqueMethods = new Set(allocations.map((allocation) => allocation.method));
    const subtotal = value.items.reduce(
      (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
      0,
    );
    const grandTotal = Math.max(
      0,
      Math.round(
        (subtotal -
          Number(value.discount_amount) +
          (value.fulfillment_method === 'PICKUP' ? 0 : Number(value.shipping_fee))) *
          100,
      ) / 100,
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
