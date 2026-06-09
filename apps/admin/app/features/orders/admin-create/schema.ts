import { z } from 'zod';

export const createAdminOrderSchema = z.object({
  customer_id: z.string().min(1, 'Please select a customer'),
  receiver_name: z.string().trim().min(1, 'Receiver name is required'),
  email: z.string().trim().email('Invalid email address'),
  receiver_phone: z.string().trim().min(1, 'Phone is required'),
  shipping_address: z.string().trim().min(1, 'Shipping address is required'),
  zip_code: z.string().trim().min(1, 'Postcode is required'),
  address_line1: z.string().trim().min(1, 'Address line 1 is required'),
  city: z.string().trim().min(1, 'City is required'),
  country: z.string().trim().min(1, 'Country is required'),
  postal_code: z.string().trim().min(1, 'Postal code is required'),
  discount_amount: z.coerce.number().min(0),
  shipping_fee: z.coerce.number().min(0),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        quantity: z.coerce.number().min(1),
        unit_price: z.coerce.number().min(0),
      }),
    )
    .min(1, 'Please add at least one product'),
});

export const confirmAdminOrderSchema = z.object({
  order_status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPING',
    'DELIVERED',
    'CANCELLED',
  ]),
  payment_status: z.enum(['PENDING', 'PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED']),
  payment_method: z.enum(['STRIPE', 'PAYPAL', 'BANK_TRANSFER', 'CASH_ON_DELIVERY']),
  transaction_id: z.string().optional(),
});
