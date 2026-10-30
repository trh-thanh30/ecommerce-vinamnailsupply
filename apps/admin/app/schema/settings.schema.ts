import { INVOICE_TEMPLATE_KEYS } from '@repo/shared';
import { z } from 'zod';

const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');
const optionalText = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex color like #111827');
const shortLabel = z.string().trim().min(1, 'Required').max(60, 'Too long');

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

const templateColorsEntry = z.object({
  primary: hexColor,
  secondary: hexColor,
  accent: hexColor,
});

export const invoiceSettingSchema = z.object({
  template_key: z.enum(INVOICE_TEMPLATE_KEYS),
  brand_name: z.string().trim().min(1, 'Brand name is required').max(120, 'Brand name is too long'),
  logo_url: z
    .string()
    .trim()
    .max(1000, 'Logo URL is too long')
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null)),
  business_address: z
    .string()
    .trim()
    .min(1, 'Business address is required')
    .max(500, 'Business address is too long'),
  contact_email: z
    .string()
    .trim()
    .min(1, 'Contact email is required')
    .max(160, 'Contact email is too long'),
  seller_name: z
    .string()
    .trim()
    .min(1, 'Seller name is required')
    .max(120, 'Seller name is too long'),
  footer_note: z
    .string()
    .trim()
    .min(1, 'Footer note is required')
    .max(500, 'Footer note is too long'),
  payment_note: z.string().trim().max(500, 'Payment note is too long'),
  invoice_title: z
    .string()
    .trim()
    .min(1, 'Invoice title is required')
    .max(80, 'Invoice title is too long'),
  invoice_number_label: shortLabel,
  invoice_date_label: shortLabel,
  customer_label: shortLabel,
  payment_label: shortLabel,
  products_label: shortLabel,
  price_label: shortLabel,
  quantity_label: shortLabel,
  amount_label: shortLabel,
  subtotal_label: shortLabel,
  discount_label: shortLabel,
  shipping_label: shortLabel,
  grand_total_label: shortLabel,
  sold_by_label: shortLabel,
  /** Per-template color palettes */
  template_colors: z.object({
    default: templateColorsEntry,
    modern: templateColorsEntry,
    receipt: templateColorsEntry,
  }),
  font_family: z.string().trim().min(1, 'Font is required').max(80, 'Font is too long'),
  show_sku: z.boolean(),
  show_payment_status: z.boolean(),
});

export type InvoiceSettingFormValues = z.infer<typeof invoiceSettingSchema>;

const footerLinkSchema = z.object({
  label: z.string().trim().min(1, 'Required').max(80, 'Too long'),
  href: z.string().trim().min(1, 'Required').max(500, 'Too long'),
});

const socialLinkSchema = z.object({
  platform: z.enum(['instagram', 'facebook', 'twitter', 'youtube']),
  href: z.string().trim().min(1, 'Required').max(500, 'Too long'),
});

export const storefrontSettingSchema = z.object({
  show_product_views: z.boolean(),
  show_products_sold: z.boolean(),
  homepage_product_sections: z
    .array(
      z
        .object({
          id: z.string().uuid(),
          title: z.string().trim().min(1, 'Section name is required').max(80, 'Too long'),
          fallback_strategy: z.enum(['LATEST_PRODUCTS', 'MOST_VIEWED', 'BEST_SELLERS', 'NONE']),
          selection_mode: z.enum(['DEFAULT_ALGORITHM', 'MANUAL', 'CATEGORY']),
          category_id: z.string().uuid().nullable(),
          category_sort: z.enum(['LATEST', 'MOST_VIEWED', 'BEST_SELLERS']),
          include_descendants: z.boolean(),
          product_limit: z.coerce.number().int().min(1).max(60),
          is_active: z.boolean(),
          pinned_product_ids: z.array(z.string().uuid()).max(60),
          excluded_product_ids: z.array(z.string().uuid()).max(60),
        })
        .superRefine((section, context) => {
          if (
            section.fallback_strategy === 'NONE' &&
            section.selection_mode === 'DEFAULT_ALGORITHM'
          ) {
            context.addIssue({
              code: 'custom',
              path: ['selection_mode'],
              message: 'Custom sections require manual or category products',
            });
          }

          if (section.selection_mode === 'CATEGORY' && !section.category_id) {
            context.addIssue({
              code: 'custom',
              path: ['category_id'],
              message: 'Select a category',
            });
          }

          if (section.pinned_product_ids.length > section.product_limit) {
            context.addIssue({
              code: 'custom',
              path: ['pinned_product_ids'],
              message: 'Pinned products cannot exceed the product limit',
            });
          }

          if (
            section.pinned_product_ids.some((productId) =>
              section.excluded_product_ids.includes(productId),
            )
          ) {
            context.addIssue({
              code: 'custom',
              path: ['excluded_product_ids'],
              message: 'A product cannot be both manual and excluded',
            });
          }
        }),
    )
    .min(3, 'All three system sections are required')
    .max(12, 'A maximum of 12 homepage sections is allowed'),
  header_category_ids: z.array(z.string()),
  hero_banners: z.array(
    z.object({
      id: z.string().trim().min(1, 'Required').max(80, 'Too long'),
      desktop_image_url: z.string().trim().max(1000),
      mobile_image_url: z.string().trim().max(1000),
      alt_text: z.string().trim().min(1, 'Alt text is required').max(160, 'Too long'),
      is_active: z.boolean(),
    }),
  ),
  campaign_banners: z
    .array(
      z.object({
        id: z.string().trim().min(1, 'Required').max(80, 'Too long'),
        image_url: z.string().trim().min(1, 'Image is required').max(1000),
        alt_text: z.string().trim().min(1, 'Alt text is required').max(160, 'Too long'),
        href: z.string().trim().min(1, 'Link is required').max(500, 'Too long'),
        is_active: z.boolean(),
      }),
    )
    .length(2, 'Campaign banners must have exactly 2 items'),
  mini_banners: z
    .array(
      z.object({
        id: z.string().trim().min(1, 'Required').max(80, 'Too long'),
        image_url: z.string().trim().min(1, 'Image is required').max(1000),
        title: z.string().trim().min(1, 'Title is required').max(160, 'Too long'),
        description: z.string().trim().min(1, 'Description is required').max(300, 'Too long'),
        href: z.string().trim().min(1, 'Link is required').max(500, 'Too long'),
        is_active: z.boolean(),
      }),
    )
    .length(3, 'Mini banners must have exactly 3 items'),
  footer_config: z.object({
    brand_description: z.string().trim().min(1, 'Required').max(500, 'Too long'),
    explore_title: z.string().trim().min(1, 'Required').max(80, 'Too long'),
    explore_links: z.array(footerLinkSchema).max(12),
    information_title: z.string().trim().min(1, 'Required').max(80, 'Too long'),
    address: z.string().trim().min(1, 'Required').max(500, 'Too long'),
    phone: z.string().trim().min(1, 'Required').max(80, 'Too long'),
    email: z.string().trim().min(1, 'Required').max(160, 'Too long'),
    business_hours: z.array(z.string().trim().min(1, 'Required').max(80, 'Too long')).max(8),
    newsletter_title: z.string().trim().min(1, 'Required').max(80, 'Too long'),
    newsletter_description: z.string().trim().min(1, 'Required').max(300, 'Too long'),
    copyright_name: z.string().trim().min(1, 'Required').max(80, 'Too long'),
    copyright_note: z.string().trim().min(1, 'Required').max(160, 'Too long'),
    social_links: z.array(socialLinkSchema).max(4),
  }),
});

export type StorefrontSettingFormValues = z.infer<typeof storefrontSettingSchema>;
export const homepageSectionsSettingSchema = storefrontSettingSchema.pick({
  homepage_product_sections: true,
});
export const storefrontGeneralSettingSchema = storefrontSettingSchema.omit({
  homepage_product_sections: true,
});
export type HomepageSectionsSettingFormValues = z.infer<typeof homepageSectionsSettingSchema>;
export type StorefrontGeneralSettingFormValues = z.infer<typeof storefrontGeneralSettingSchema>;
