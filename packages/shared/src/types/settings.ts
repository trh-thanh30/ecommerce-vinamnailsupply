export const INVOICE_TEMPLATE_KEYS = ['default', 'receipt', 'modern'] as const;

export type InvoiceTemplateKey = (typeof INVOICE_TEMPLATE_KEYS)[number];

export const INVOICE_TEMPLATE_OPTIONS: Array<{
  value: InvoiceTemplateKey;
  label: string;
  description: string;
}> = [
  {
    value: 'default',
    label: 'Default',
    description: 'Classic A4 invoice with full order details.',
  },
  {
    value: 'receipt',
    label: 'Receipt',
    description: 'Narrow receipt-style layout for compact PDFs.',
  },
  {
    value: 'modern',
    label: 'Modern',
    description: 'Clean statement layout with stronger totals and customer blocks.',
  },
];

export const INVOICE_FONT_OPTIONS = [
  'Arial',
  'Helvetica',
  'Georgia',
  'Times New Roman',
  'Verdana',
] as const;

export const INVOICE_COLOR_PRESETS = [
  {
    id: 'professional',
    label: 'Professional',
    colors: { primary: '#1E3A8A', secondary: '#64748B', accent: '#F1F5F9' },
  },
  {
    id: 'luxury',
    label: 'Luxury Gold',
    colors: { primary: '#000000', secondary: '#B8860B', accent: '#FAFAFA' },
  },
  {
    id: 'rose',
    label: 'Rose Garden',
    colors: { primary: '#EC4899', secondary: '#8B5CF6', accent: '#FDF2F8' },
  },
  {
    id: 'midnight',
    label: 'Midnight Gold',
    colors: { primary: '#1C1917', secondary: '#CA8A04', accent: '#FAFAF9' },
  },
  {
    id: 'ocean',
    label: 'Ocean Royal',
    colors: { primary: '#1E3A8A', secondary: '#CA8A04', accent: '#F8FAFC' },
  },
  {
    id: 'forest',
    label: 'Forest Zen',
    colors: { primary: '#064E3B', secondary: '#D97706', accent: '#F0FDF4' },
  },
  {
    id: 'sweet',
    label: 'Sweet Beauty',
    colors: { primary: '#F472B6', secondary: '#A78BFA', accent: '#FFF1F2' },
  },
] as const;

/** Colors for a single template */
export interface InvoiceTemplateColors {
  primary: string;
  secondary: string;
  accent: string;
  /** Index signature required for Prisma JSON field compatibility */
  [key: string]: string;
}

/** Per-template color map — one entry per template key */
export type InvoiceTemplateColorMap = {
  [K in InvoiceTemplateKey]: InvoiceTemplateColors;
} & { [key: string]: InvoiceTemplateColors };

export const DEFAULT_TEMPLATE_COLORS: InvoiceTemplateColorMap = {
  default: { primary: '#111827', secondary: '#6B7280', accent: '#F3F4F6' },
  modern: { primary: '#111827', secondary: '#6B7280', accent: '#F3F4F6' },
  receipt: { primary: '#111827', secondary: '#6B7280', accent: '#F3F4F6' },
};

export const DEFAULT_INVOICE_SETTING_VALUES = {
  template_key: 'default' as InvoiceTemplateKey,
  brand_name: 'Vinam Nails Supply',
  logo_url: null,
  business_address: 'EWM House, Regent Street, Liverpool, England. L3 7BN',
  contact_email: 'admin@vinamnailsupply.co.uk',
  seller_name: 'Vinam Nails Supply',
  footer_note: 'This invoice was generated electronically.',
  payment_note: null,
  invoice_title: 'INVOICE',
  invoice_number_label: 'No',
  invoice_date_label: 'Date',
  customer_label: 'Customer',
  payment_label: 'Payment',
  products_label: 'Products',
  price_label: 'Price',
  quantity_label: 'Qty',
  amount_label: 'Amount',
  subtotal_label: 'Subtotal',
  discount_label: 'Discount',
  shipping_label: 'Shipping',
  grand_total_label: 'Grand',
  sold_by_label: 'Sold by',
  template_colors: DEFAULT_TEMPLATE_COLORS,
  font_family: 'Arial',
  show_sku: false,
  show_payment_status: true,
} satisfies Omit<InvoiceSetting, 'id' | 'created_at' | 'updated_at'>;

export interface InvoiceSetting {
  id: string;
  template_key: InvoiceTemplateKey;
  brand_name: string;
  logo_url?: string | null;
  business_address: string;
  contact_email: string;
  seller_name: string;
  footer_note: string;
  payment_note?: string | null;
  invoice_title: string;
  invoice_number_label: string;
  invoice_date_label: string;
  customer_label: string;
  payment_label: string;
  products_label: string;
  price_label: string;
  quantity_label: string;
  amount_label: string;
  subtotal_label: string;
  discount_label: string;
  shipping_label: string;
  grand_total_label: string;
  sold_by_label: string;
  /** Per-template color palettes */
  template_colors: InvoiceTemplateColorMap;
  font_family: string;
  show_sku: boolean;
  show_payment_status: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export type UpdateInvoiceSettingPayload = Omit<InvoiceSetting, 'id' | 'created_at' | 'updated_at'>;

export interface StorefrontFooterLink {
  label: string;
  href: string;
}

export interface StorefrontSocialLink {
  platform: 'instagram' | 'facebook' | 'twitter' | 'youtube';
  href: string;
}

export interface StorefrontFooterConfig {
  brand_description: string;
  explore_title: string;
  explore_links: StorefrontFooterLink[];
  information_title: string;
  address: string;
  phone: string;
  email: string;
  business_hours: string[];
  newsletter_title: string;
  newsletter_description: string;
  copyright_name: string;
  copyright_note: string;
  social_links: StorefrontSocialLink[];
}

export const HOMEPAGE_PRODUCT_SECTION_FALLBACKS = [
  'LATEST_PRODUCTS',
  'MOST_VIEWED',
  'BEST_SELLERS',
  'NONE',
] as const;

export type HomepageProductSectionFallback = (typeof HOMEPAGE_PRODUCT_SECTION_FALLBACKS)[number];

export const HOMEPAGE_PRODUCT_SECTION_SELECTION_MODES = [
  'DEFAULT_ALGORITHM',
  'MANUAL',
  'CATEGORY',
] as const;

export type HomepageProductSectionSelectionMode =
  (typeof HOMEPAGE_PRODUCT_SECTION_SELECTION_MODES)[number];

export const HOMEPAGE_PRODUCT_SECTION_CATEGORY_SORTS = [
  'LATEST',
  'MOST_VIEWED',
  'BEST_SELLERS',
] as const;

export type HomepageProductSectionCategorySort =
  (typeof HOMEPAGE_PRODUCT_SECTION_CATEGORY_SORTS)[number];

export interface HomepageProductSection {
  id: string;
  key: string;
  title: string;
  selection_mode: HomepageProductSectionSelectionMode;
  fallback_strategy: HomepageProductSectionFallback;
  category_id: string | null;
  category_sort: HomepageProductSectionCategorySort;
  include_descendants: boolean;
  product_limit: number;
  is_active: boolean;
  position: number;
  pinned_product_ids: string[];
  category?: {
    id: string;
    name: string;
    slug: string;
    is_active: boolean;
    is_deleted: boolean;
    parent_slug: string | null;
  } | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export type UpdateHomepageProductSectionPayload = Pick<
  HomepageProductSection,
  'title' | 'product_limit' | 'is_active'
>;

export type CreateHomepageProductSectionPayload = Pick<
  HomepageProductSection,
  | 'title'
  | 'category_id'
  | 'category_sort'
  | 'include_descendants'
  | 'product_limit'
  | 'is_active'
  | 'pinned_product_ids'
> & { selection_mode: 'MANUAL' | 'CATEGORY' };

export interface ReplaceHomepageProductSectionPinsPayload {
  pinned_product_ids: string[];
}

export type HomepageProductSectionProductOrigin = 'PINNED' | 'ALGORITHM' | 'CATEGORY';

export type HomepageProductSectionResolutionInput = Pick<
  HomepageProductSection,
  | 'selection_mode'
  | 'fallback_strategy'
  | 'category_id'
  | 'category_sort'
  | 'include_descendants'
  | 'product_limit'
  | 'pinned_product_ids'
  | 'category'
>;

export interface HomepageProductSectionResolvedItem {
  product: import('./product').Product;
  origin: HomepageProductSectionProductOrigin;
}

export interface HomepageProductSectionResolution {
  source: {
    mode: HomepageProductSectionSelectionMode;
    fallback_strategy: HomepageProductSectionFallback;
    category_id: string | null;
    category_name: string | null;
    category_sort: HomepageProductSectionCategorySort;
    include_descendants: boolean;
  };
  counts: {
    pinned: number;
    automatic: number;
    total: number;
    limit: number;
  };
  unavailable_pinned_product_ids: string[];
  items: HomepageProductSectionResolvedItem[];
}

export type PreviewHomepageProductSectionPayload = Omit<
  HomepageProductSectionResolutionInput,
  'category'
>;

export interface ReorderHomepageProductSectionsPayload {
  section_ids: string[];
}

export type UpdateHomepageProductSectionSourcePayload =
  | { selection_mode: 'DEFAULT_ALGORITHM' | 'MANUAL' }
  | {
      selection_mode: 'CATEGORY';
      category_id: string;
      category_sort: HomepageProductSectionCategorySort;
      include_descendants: boolean;
    };

export interface StorefrontSetting {
  id: string;
  home_best_sellers_limit: number;
  home_latest_products_limit: number;
  home_most_viewed_limit: number;
  header_category_ids: string[];
  hero_banners: StorefrontHeroBanner[];
  campaign_banners: StorefrontCampaignBanner[];
  mini_banners: StorefrontMiniBanner[];
  footer_config: StorefrontFooterConfig;
  homepage_product_sections: HomepageProductSection[];
  created_at: Date | string;
  updated_at: Date | string;
}

export interface StorefrontHomepageProductSection {
  section: HomepageProductSection;
  products: import('./product').Product[];
}

export interface StorefrontHomepageData {
  setting: StorefrontSetting;
  product_sections: StorefrontHomepageProductSection[];
}

export interface StorefrontHeroBanner {
  id: string;
  desktop_image_url: string;
  mobile_image_url: string;
  alt_text: string;
  is_active: boolean;
}

export interface StorefrontCampaignBanner {
  id: string;
  image_url: string;
  alt_text: string;
  href: string;
  is_active: boolean;
}

export interface StorefrontMiniBanner {
  id: string;
  image_url: string;
  title: string;
  description: string;
  href: string;
  is_active: boolean;
}

export const DEFAULT_STOREFRONT_HERO_BANNERS: StorefrontHeroBanner[] = [
  {
    id: 'default_banner_1',
    desktop_image_url: '/banner_0.jpg',
    mobile_image_url: '/mobile_banner_1.jpg',
    alt_text: 'Storefront banner 1',
    is_active: true,
  },
  {
    id: 'default_banner_2',
    desktop_image_url: '/banner_1.jpg',
    mobile_image_url: '/mobile_banner_2.jpg',
    alt_text: 'Storefront banner 2',
    is_active: true,
  },
  {
    id: 'default_banner_3',
    desktop_image_url: '/banner_2.jpg',
    mobile_image_url: '/mobile_banner_3.jpg',
    alt_text: 'Storefront banner 3',
    is_active: true,
  },
];

export const DEFAULT_STOREFRONT_CAMPAIGN_BANNERS: StorefrontCampaignBanner[] = [
  {
    id: 'default_campaign_1',
    image_url: '/home/left-side-promo33.jpg',
    alt_text: 'New arrivals',
    href: '/new-product',
    is_active: true,
  },
  {
    id: 'default_campaign_2',
    image_url: '/home/right-side-promo-new.jpg',
    alt_text: 'New sales',
    href: '/sale',
    is_active: true,
  },
];

export const DEFAULT_STOREFRONT_MINI_BANNERS: StorefrontMiniBanner[] = [
  {
    id: 'default_mini_1',
    image_url: '/home/opi-infinite-shine.jpg',
    title: 'OPI Infinite Shine 2',
    description: 'Regular Polish, gel-like shine',
    href: '#',
    is_active: true,
  },
  {
    id: 'default_mini_2',
    image_url: '/home/cnd-treatment.jpeg',
    title: 'Essential CND Care',
    description: 'Strengthen, Nourish and Revive your nails!',
    href: '#',
    is_active: true,
  },
  {
    id: 'default_mini_3',
    image_url: '/home/sale-pedicre-chair-2-400x400-1.jpg',
    title: 'Pedicure Chair Sale',
    description: 'Extended sale on all Pedicure Chairs *while stocks last',
    href: '#',
    is_active: true,
  },
];

export const DEFAULT_STOREFRONT_FOOTER_CONFIG: StorefrontFooterConfig = {
  brand_description:
    'Elevating the nail industry with premium supplies and artistic innovation. Discover the standard of professional beauty.',
  explore_title: 'Explore',
  explore_links: [
    { label: 'Contact Us', href: '/contact' },
    { label: 'Shipping & Returns', href: '/shipping' },
    { label: 'Terms & Conditions', href: '/terms' },
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Cookie Policy', href: '/cookies' },
    { label: 'FAQs', href: '/faqs' },
  ],
  information_title: 'Information',
  address: 'EWM House, Regent Street, Liverpool, England. L3 7BN',
  phone: '+44 73 8370 8370',
  email: 'admin@vinamnailsupply.co.uk',
  business_hours: ['Mon - Fri: 9am - 6pm', 'Sat: 10am - 4pm'],
  newsletter_title: 'Newsletter',
  newsletter_description: 'Join our exclusive list for the latest trends and professional offers.',
  copyright_name: 'Vinam Nails Supply',
  copyright_note: 'Made for the nail industry.',
  social_links: [
    { platform: 'instagram', href: '#' },
    { platform: 'facebook', href: '#' },
    { platform: 'twitter', href: '#' },
    { platform: 'youtube', href: '#' },
  ],
};

export const DEFAULT_STOREFRONT_SETTING_VALUES = {
  home_best_sellers_limit: 20,
  home_latest_products_limit: 20,
  home_most_viewed_limit: 20,
  header_category_ids: [],
  hero_banners: DEFAULT_STOREFRONT_HERO_BANNERS,
  campaign_banners: DEFAULT_STOREFRONT_CAMPAIGN_BANNERS,
  mini_banners: DEFAULT_STOREFRONT_MINI_BANNERS,
  footer_config: DEFAULT_STOREFRONT_FOOTER_CONFIG,
} satisfies Omit<
  StorefrontSetting,
  'id' | 'homepage_product_sections' | 'created_at' | 'updated_at'
>;

export const DEFAULT_HOMEPAGE_PRODUCT_SECTIONS: HomepageProductSection[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    key: 'most-viewed',
    title: 'MOST VIEWED',
    selection_mode: 'DEFAULT_ALGORITHM',
    fallback_strategy: 'MOST_VIEWED',
    category_id: null,
    category_sort: 'LATEST',
    include_descendants: true,
    product_limit: DEFAULT_STOREFRONT_SETTING_VALUES.home_most_viewed_limit,
    is_active: true,
    position: 0,
    pinned_product_ids: [],
    created_at: '',
    updated_at: '',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    key: 'latest-products',
    title: 'LATEST PRODUCTS',
    selection_mode: 'DEFAULT_ALGORITHM',
    fallback_strategy: 'LATEST_PRODUCTS',
    category_id: null,
    category_sort: 'LATEST',
    include_descendants: true,
    product_limit: DEFAULT_STOREFRONT_SETTING_VALUES.home_latest_products_limit,
    is_active: true,
    position: 1,
    pinned_product_ids: [],
    created_at: '',
    updated_at: '',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    key: 'best-sellers',
    title: 'BEST SELLERS',
    selection_mode: 'DEFAULT_ALGORITHM',
    fallback_strategy: 'BEST_SELLERS',
    category_id: null,
    category_sort: 'LATEST',
    include_descendants: true,
    product_limit: DEFAULT_STOREFRONT_SETTING_VALUES.home_best_sellers_limit,
    is_active: true,
    position: 2,
    pinned_product_ids: [],
    created_at: '',
    updated_at: '',
  },
];

export type UpdateStorefrontSettingPayload = Partial<
  Omit<StorefrontSetting, 'id' | 'homepage_product_sections' | 'created_at' | 'updated_at'>
>;

export type SaveHomepageProductSectionPayload = Pick<
  HomepageProductSection,
  | 'id'
  | 'title'
  | 'selection_mode'
  | 'fallback_strategy'
  | 'category_id'
  | 'category_sort'
  | 'include_descendants'
  | 'product_limit'
  | 'is_active'
  | 'pinned_product_ids'
>;

export type SaveStorefrontHomepagePayload = UpdateStorefrontSettingPayload & {
  homepage_product_sections: SaveHomepageProductSectionPayload[];
};
