import { Injectable } from '@nestjs/common';
import { asset_type, Prisma, type User } from '@prisma/client';
import {
  DEFAULT_STOREFRONT_CAMPAIGN_BANNERS,
  DEFAULT_STOREFRONT_FOOTER_CONFIG,
  DEFAULT_STOREFRONT_HERO_BANNERS,
  DEFAULT_STOREFRONT_MINI_BANNERS,
  DEFAULT_STOREFRONT_SETTING_VALUES,
  type StorefrontCampaignBanner,
  type StorefrontFooterConfig,
  type StorefrontHeroBanner,
  type StorefrontMiniBanner,
} from '@repo/shared';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AssetsService } from 'app/module/assets/assets.service';
import { AssetAccessTypeDto } from 'app/module/assets/dto/upload-asset.dto';
import {
  UpdateStorefrontHeroBannersDto,
  UpdateStorefrontSettingDto,
} from './dto/storefront-setting.dto';

export const DEFAULT_STOREFRONT_SETTING_ID = 'default';
const STOREFRONT_BANNER_FOLDER = 'storefront-banners';
const CAMPAIGN_BANNER_COUNT = 2;
const MINI_BANNER_COUNT = 3;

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

type StorefrontSettingPayload = {
  home_best_sellers_limit?: number;
  home_latest_products_limit?: number;
  header_category_ids?: string[];
  hero_banners?: Prisma.InputJsonValue;
  campaign_banners?: Prisma.InputJsonValue;
  mini_banners?: Prisma.InputJsonValue;
  footer_config?: Prisma.InputJsonValue;
};

@Injectable()
export class StorefrontSettingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assetsService: AssetsService,
  ) {}

  async getSetting() {
    const setting = await this.prisma.storefrontSetting.upsert({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      update: {},
      create: DEFAULT_STOREFRONT_SETTING,
    });

    const hasHeroBanners = this.hasHeroBanners(setting.hero_banners);
    const hasCampaignBanners = this.hasCampaignBanners(
      setting.campaign_banners,
    );
    const hasMiniBanners = this.hasMiniBanners(setting.mini_banners);

    if (hasHeroBanners && hasCampaignBanners && hasMiniBanners) {
      return setting;
    }

    return this.prisma.storefrontSetting.update({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      data: {
        ...(hasHeroBanners
          ? {}
          : {
              hero_banners:
                DEFAULT_STOREFRONT_HERO_BANNERS as unknown as Prisma.InputJsonValue,
            }),
        ...(hasCampaignBanners
          ? {}
          : {
              campaign_banners:
                DEFAULT_STOREFRONT_CAMPAIGN_BANNERS as unknown as Prisma.InputJsonValue,
            }),
        ...(hasMiniBanners
          ? {}
          : {
              mini_banners:
                DEFAULT_STOREFRONT_MINI_BANNERS as unknown as Prisma.InputJsonValue,
            }),
      },
    });
  }

  async updateSetting(dto: UpdateStorefrontSettingDto) {
    const current =
      dto.hero_banners || dto.campaign_banners || dto.mini_banners
        ? await this.getSetting()
        : null;
    const payload = this.normalizePayload(dto);

    const setting = await this.prisma.storefrontSetting.upsert({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      create: {
        ...DEFAULT_STOREFRONT_SETTING,
        ...payload,
      },
      update: payload,
    });

    if (current && payload.hero_banners) {
      await this.deleteRemovedBannerAssets(
        current.hero_banners,
        payload.hero_banners,
      );
    }

    if (current && payload.campaign_banners) {
      await this.deleteRemovedBannerAssets(
        current.campaign_banners,
        payload.campaign_banners,
      );
    }

    if (current && payload.mini_banners) {
      await this.deleteRemovedBannerAssets(
        current.mini_banners,
        payload.mini_banners,
      );
    }

    return setting;
  }

  async updateHeroBanners(dto: UpdateStorefrontHeroBannersDto) {
    const current = await this.getSetting();
    const hero_banners = this.normalizeHeroBanners(dto.hero_banners);

    const setting = await this.prisma.storefrontSetting.upsert({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      create: {
        ...DEFAULT_STOREFRONT_SETTING,
        hero_banners: hero_banners,
      },
      update: {
        hero_banners: hero_banners,
      },
    });

    await this.deleteRemovedBannerAssets(current.hero_banners, hero_banners);

    return setting;
  }

  uploadHeroBannerImage(user: User, file: Express.Multer.File) {
    return this.assetsService.uploadFile(user, file, {
      type: asset_type.BANNER,
      folder: STOREFRONT_BANNER_FOLDER,
      entityType: 'storefront-banner',
      accessType: AssetAccessTypeDto.PUBLIC,
    });
  }

  private normalizePayload(dto: UpdateStorefrontSettingDto) {
    const payload: StorefrontSettingPayload = {};

    if (dto.home_best_sellers_limit !== undefined) {
      payload.home_best_sellers_limit = dto.home_best_sellers_limit;
    }

    if (dto.home_latest_products_limit !== undefined) {
      payload.home_latest_products_limit = dto.home_latest_products_limit;
    }

    if (dto.header_category_ids) {
      payload.header_category_ids = Array.from(
        new Set(dto.header_category_ids),
      );
    }

    if (dto.hero_banners) {
      payload.hero_banners = this.normalizeHeroBanners(
        dto.hero_banners as StorefrontHeroBanner[],
      );
    }

    if (dto.campaign_banners) {
      payload.campaign_banners = this.normalizeCampaignBanners(
        dto.campaign_banners as StorefrontCampaignBanner[],
      );
    }

    if (dto.mini_banners) {
      payload.mini_banners = this.normalizeMiniBanners(
        dto.mini_banners as StorefrontMiniBanner[],
      );
    }

    if (dto.footer_config) {
      payload.footer_config = this.normalizeFooterConfig(
        dto.footer_config as StorefrontFooterConfig,
      );
    }

    return payload;
  }

  private normalizeHeroBanners(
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

  private normalizeCampaignBanners(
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
        is_active: banner?.is_active !== false,
      };
    });
  }

  private normalizeMiniBanners(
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
        is_active: banner?.is_active !== false,
      };
    });
  }

  private normalizeFooterConfig(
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
        .map((link) => ({
          platform: link.platform,
          href: trimText(link.href),
        }))
        .filter((link) => link.href),
    };
  }

  private async deleteRemovedBannerAssets(
    previousBanners: unknown,
    nextBanners: unknown,
  ) {
    const nextUrls = new Set(this.extractBannerImageUrls(nextBanners));
    const removedUrls = this.extractBannerImageUrls(previousBanners).filter(
      (url) => !nextUrls.has(url),
    );

    await Promise.all(
      Array.from(new Set(removedUrls)).map((url) =>
        this.assetsService.deleteAssetByUrl(url, {
          folder: STOREFRONT_BANNER_FOLDER,
          types: [asset_type.BANNER, asset_type.THUMBNAIL],
        }),
      ),
    );
  }

  private extractBannerImageUrls(banners: unknown): string[] {
    if (!Array.isArray(banners)) {
      return [];
    }

    return banners.flatMap((banner) => {
      if (!banner || typeof banner !== 'object') {
        return [];
      }

      const desktopUrl = (banner as { desktop_image_url?: unknown })
        .desktop_image_url;
      const mobileUrl = (banner as { mobile_image_url?: unknown })
        .mobile_image_url;
      const campaignUrl = (banner as { image_url?: unknown }).image_url;

      return [desktopUrl, mobileUrl, campaignUrl].filter(
        (url): url is string =>
          typeof url === 'string' && url.trim().length > 0,
      );
    });
  }

  private hasHeroBanners(banners: unknown): boolean {
    if (!Array.isArray(banners)) {
      return false;
    }

    return banners.some((banner) => {
      if (!banner || typeof banner !== 'object') {
        return false;
      }

      const desktopUrl = (banner as { desktop_image_url?: unknown })
        .desktop_image_url;
      const mobileUrl = (banner as { mobile_image_url?: unknown })
        .mobile_image_url;

      return [desktopUrl, mobileUrl].some(
        (url) => typeof url === 'string' && url.trim().length > 0,
      );
    });
  }

  private hasCampaignBanners(banners: unknown): boolean {
    if (!Array.isArray(banners)) {
      return false;
    }

    return banners.length === CAMPAIGN_BANNER_COUNT;
  }

  private hasMiniBanners(banners: unknown): boolean {
    if (!Array.isArray(banners)) {
      return false;
    }

    return banners.length === MINI_BANNER_COUNT;
  }
}
