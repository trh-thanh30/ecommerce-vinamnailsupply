import { Prisma } from '@prisma/client';
import {
  DEFAULT_STOREFRONT_CAMPAIGN_BANNERS,
  DEFAULT_STOREFRONT_FOOTER_CONFIG,
  DEFAULT_STOREFRONT_MINI_BANNERS,
  type StorefrontCampaignBanner,
  type StorefrontFooterConfig,
  type StorefrontHeroBanner,
  type StorefrontMiniBanner,
} from '@repo/shared/core';
import {
  CAMPAIGN_BANNER_COUNT,
  MINI_BANNER_COUNT,
} from '../constants/storefront-setting.constants';
import type { UpdateStorefrontSettingDto } from '../dto/storefront-setting.dto';

export type StorefrontSettingPayload = {
  home_best_sellers_limit?: number;
  home_latest_products_limit?: number;
  home_most_viewed_limit?: number;
  header_category_ids?: string[];
  hero_banners?: Prisma.InputJsonValue;
  campaign_banners?: Prisma.InputJsonValue;
  mini_banners?: Prisma.InputJsonValue;
  footer_config?: Prisma.InputJsonValue;
};

export function normalizeStorefrontPayload(
  dto: UpdateStorefrontSettingDto,
): StorefrontSettingPayload {
  const payload: StorefrontSettingPayload = {};

  if (dto.home_best_sellers_limit !== undefined) {
    payload.home_best_sellers_limit = dto.home_best_sellers_limit;
  }
  if (dto.home_latest_products_limit !== undefined) {
    payload.home_latest_products_limit = dto.home_latest_products_limit;
  }
  if (dto.home_most_viewed_limit !== undefined) {
    payload.home_most_viewed_limit = dto.home_most_viewed_limit;
  }
  if (dto.header_category_ids) {
    payload.header_category_ids = Array.from(new Set(dto.header_category_ids));
  }
  if (dto.hero_banners) {
    payload.hero_banners = normalizeHeroBanners(
      dto.hero_banners as StorefrontHeroBanner[],
    );
  }
  if (dto.campaign_banners) {
    payload.campaign_banners = normalizeCampaignBanners(
      dto.campaign_banners as StorefrontCampaignBanner[],
    );
  }
  if (dto.mini_banners) {
    payload.mini_banners = normalizeMiniBanners(
      dto.mini_banners as StorefrontMiniBanner[],
    );
  }
  if (dto.footer_config) {
    payload.footer_config = normalizeFooterConfig(
      dto.footer_config as StorefrontFooterConfig,
    );
  }

  return payload;
}

export function normalizeHeroBanners(
  banners: Array<
    Omit<StorefrontHeroBanner, 'is_active'> & { is_active?: boolean }
  >,
): Prisma.InputJsonValue {
  return banners
    .map((banner, index) => ({
      id: banner.id?.trim() || `banner_${index + 1}`,
      desktop_image_url: banner.desktop_image_url?.trim() ?? '',
      mobile_image_url: banner.mobile_image_url?.trim() ?? '',
      alt_text: banner.alt_text?.trim() || `Storefront banner ${index + 1}`,
      is_active: banner.is_active !== false,
    }))
    .filter((banner) => banner.desktop_image_url || banner.mobile_image_url);
}

export function normalizeCampaignBanners(
  banners: Array<
    Omit<StorefrontCampaignBanner, 'is_active'> & { is_active?: boolean }
  >,
): Prisma.InputJsonValue {
  return Array.from({ length: CAMPAIGN_BANNER_COUNT }, (_, index) => {
    const banner = banners[index];
    const defaultBanner = DEFAULT_STOREFRONT_CAMPAIGN_BANNERS[index];
    return {
      ...defaultBanner,
      id: banner?.id?.trim() || `campaign_${index + 1}`,
      image_url: banner?.image_url?.trim() || defaultBanner.image_url,
      alt_text: banner?.alt_text?.trim() || `Campaign banner ${index + 1}`,
      href: banner?.href?.trim() || '#',
      is_active: true,
    };
  });
}

export function normalizeMiniBanners(
  banners: Array<
    Omit<StorefrontMiniBanner, 'is_active'> & { is_active?: boolean }
  >,
): Prisma.InputJsonValue {
  return Array.from({ length: MINI_BANNER_COUNT }, (_, index) => {
    const banner = banners[index];
    const defaultBanner = DEFAULT_STOREFRONT_MINI_BANNERS[index];
    return {
      ...defaultBanner,
      id: banner?.id?.trim() || `mini_${index + 1}`,
      image_url: banner?.image_url?.trim() || defaultBanner.image_url,
      title: banner?.title?.trim() || defaultBanner.title,
      description: banner?.description?.trim() || defaultBanner.description,
      href: banner?.href?.trim() || '#',
      is_active: true,
    };
  });
}

export function normalizeFooterConfig(
  config: StorefrontFooterConfig,
): Prisma.InputJsonValue {
  const trimText = (value: string) => value.trim();
  return {
    ...DEFAULT_STOREFRONT_FOOTER_CONFIG,
    ...config,
    brand_description: trimText(config.brand_description),
    explore_title: trimText(config.explore_title),
    explore_links: config.explore_links
      .map((link) => ({
        label: trimText(link.label),
        href: trimText(link.href),
      }))
      .filter((link) => link.label && link.href),
    information_title: trimText(config.information_title),
    address: trimText(config.address),
    phone: trimText(config.phone),
    email: trimText(config.email),
    business_hours: config.business_hours.map(trimText).filter(Boolean),
    newsletter_title: trimText(config.newsletter_title),
    newsletter_description: trimText(config.newsletter_description),
    copyright_name: trimText(config.copyright_name),
    copyright_note: trimText(config.copyright_note),
    social_links: config.social_links
      .map((link) => ({ platform: link.platform, href: trimText(link.href) }))
      .filter((link) => link.href),
  };
}

export function extractBannerImageUrls(banners: unknown): string[] {
  if (!Array.isArray(banners)) return [];
  return banners.flatMap((banner) => {
    if (!banner || typeof banner !== 'object') return [];
    const desktopUrl = (banner as { desktop_image_url?: unknown })
      .desktop_image_url;
    const mobileUrl = (banner as { mobile_image_url?: unknown })
      .mobile_image_url;
    const imageUrl = (banner as { image_url?: unknown }).image_url;
    return [desktopUrl, mobileUrl, imageUrl].filter(
      (url): url is string => typeof url === 'string' && url.trim().length > 0,
    );
  });
}

export function hasHeroBanners(banners: unknown): boolean {
  return extractBannerImageUrls(banners).length > 0;
}

export function hasCampaignBanners(banners: unknown): boolean {
  return Array.isArray(banners) && banners.length === CAMPAIGN_BANNER_COUNT;
}

export function hasMiniBanners(banners: unknown): boolean {
  return Array.isArray(banners) && banners.length === MINI_BANNER_COUNT;
}

export function getLegacyLimitField(
  fallback: string,
):
  | 'home_best_sellers_limit'
  | 'home_latest_products_limit'
  | 'home_most_viewed_limit'
  | null {
  const fields = {
    BEST_SELLERS: 'home_best_sellers_limit',
    LATEST_PRODUCTS: 'home_latest_products_limit',
    MOST_VIEWED: 'home_most_viewed_limit',
  } as const;
  return fields[fallback as keyof typeof fields] ?? null;
}
