import { Prisma } from '@prisma/client';
import {
  DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
  DEFAULT_STOREFRONT_CAMPAIGN_BANNERS,
  DEFAULT_STOREFRONT_FOOTER_CONFIG,
  DEFAULT_STOREFRONT_HERO_BANNERS,
  DEFAULT_STOREFRONT_MINI_BANNERS,
  DEFAULT_STOREFRONT_SETTING_VALUES,
} from '@repo/shared/core';

export const DEFAULT_STOREFRONT_SETTING_ID = 'default';
export const STOREFRONT_BANNER_FOLDER = 'storefront-banners';
export const CAMPAIGN_BANNER_COUNT = 2;
export const MINI_BANNER_COUNT = 3;
export const STOREFRONT_HOMEPAGE_CACHE_TTL_SECONDS = 120;
export const STOREFRONT_HOMEPAGE_CACHE_PREFIX = 'storefront:homepage:v1';

export const DEFAULT_STOREFRONT_SETTING = {
  id: DEFAULT_STOREFRONT_SETTING_ID,
  ...DEFAULT_STOREFRONT_SETTING_VALUES,
  hero_banners:
    DEFAULT_STOREFRONT_HERO_BANNERS as unknown as Prisma.InputJsonValue,
  campaign_banners:
    DEFAULT_STOREFRONT_CAMPAIGN_BANNERS as unknown as Prisma.InputJsonValue,
  mini_banners:
    DEFAULT_STOREFRONT_MINI_BANNERS as unknown as Prisma.InputJsonValue,
  footer_config:
    DEFAULT_STOREFRONT_FOOTER_CONFIG as unknown as Prisma.InputJsonValue,
};

export const DEFAULT_HOMEPAGE_PRODUCT_SECTION_CREATE_DATA =
  DEFAULT_HOMEPAGE_PRODUCT_SECTIONS.map((section) => ({
    id: section.id,
    key: section.key,
    title: section.title,
    selection_mode: section.selection_mode,
    fallback_strategy: section.fallback_strategy,
    category_id: section.category_id,
    category_sort: section.category_sort,
    include_descendants: section.include_descendants,
    product_limit: section.product_limit,
    is_active: section.is_active,
    position: section.position,
  }));

export const HOMEPAGE_PRODUCT_SECTION_INCLUDE = {
  homepage_product_sections: {
    orderBy: { position: 'asc' as const },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
          is_active: true,
          is_deleted: true,
          parent: { select: { slug: true } },
        },
      },
      pinned_products: {
        orderBy: { position: 'asc' as const },
        select: { product_id: true },
      },
      excluded_products: {
        select: { product_id: true },
      },
    },
  },
};
