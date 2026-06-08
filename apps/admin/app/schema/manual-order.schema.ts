import { z } from 'zod';

const trimmedRequired = (message: string) => z.string().trim().min(1, message);
const nonNegativeNumber = (message: string) =>
  z.coerce.number({ message }).finite(message).min(0, message);

export const manualOrderItemSchema = z.object({
  product_id: trimmedRequired('Product is required'),
  variant_id: z.string().nullable().optional(),
  name: trimmedRequired('Item name is required'),
  sku: z.string().trim().optional().nullable(),
  image_url: z.string().trim().optional().nullable(),
  attributes: z.record(z.string(), z.unknown()).optional().nullable(),
  unit_price: nonNegativeNumber('Unit price must be zero or greater'),
  quantity: z.coerce.number().finite('Quantity is required').min(1, 'Quantity must be at least 1'),
  total_price: nonNegativeNumber('Total must be zero or greater'),
  tax_category_id: z.string().nullable().optional(),
  tax_category_code: z.string().nullable().optional(),
  tax_category_name: z.string().nullable().optional(),
  tax_rate: nonNegativeNumber('Tax rate must be zero or greater').optional().nullable(),
  tax_amount: nonNegativeNumber('Tax amount must be zero or greater').optional().nullable(),
  tax_label: z.string().trim().optional().nullable(),
});

export const manualOrderSchema = z.object({
  customer_id: trimmedRequired('Please select a customer'),
  customer_tier: z.enum(['MEMBER', 'WHOLESALE']),
  invoice_number: z.string().trim().optional(),
  invoice_date: trimmedRequired('Invoice date is required'),
  receiver_name: trimmedRequired('Receiver name is required'),
  email: z.string().trim().email('Invalid email address'),
  receiver_phone: trimmedRequired('Phone is required'),
  shipping_address: trimmedRequired('Shipping address is required'),
  zip_code: trimmedRequired('Postcode is required'),
  address_id: z.string().optional().nullable(),
  address_line1: trimmedRequired('Address line 1 is required'),
  address_line2: z.string().trim().optional().nullable(),
  city: trimmedRequired('City is required'),
  state: z.string().trim().optional().nullable(),
  country: trimmedRequired('Country is required'),
  postal_code: trimmedRequired('Postal code is required'),
  subtotal: nonNegativeNumber('Subtotal must be zero or greater'),
  discount_amount: nonNegativeNumber('Discount must be zero or greater'),
  shipping_fee: nonNegativeNumber('Shipping fee must be zero or greater'),
  vat_enabled: z.boolean(),
  vat_rate: nonNegativeNumber('VAT rate must be zero or greater'),
  vat_label: trimmedRequired('VAT label is required'),
  vat_amount: nonNegativeNumber('VAT amount must be zero or greater'),
  tax_mode: z.enum(['INCLUDED', 'EXCLUDED']),
  total_amount: nonNegativeNumber('Grand total must be zero or greater'),
  note: z.string().optional().nullable(),
  items: z.array(manualOrderItemSchema).min(1, 'Please add at least one product'),
});

export const offlineManualOrderCustomerSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  full_name: trimmedRequired('Full name is required'),
  phone: trimmedRequired('Phone is required'),
  address: trimmedRequired('Address is required'),
  postcode: trimmedRequired('Postcode is required'),
  customer_tier: z.enum(['MEMBER', 'WHOLESALE']),
});

export type ManualOrderFormValues = z.infer<typeof manualOrderSchema>;
export type OfflineManualOrderCustomerFormValues = z.infer<typeof offlineManualOrderCustomerSchema>;
