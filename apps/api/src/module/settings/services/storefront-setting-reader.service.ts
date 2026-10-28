import { Injectable } from '@nestjs/common';
import {
  DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
  DEFAULT_STOREFRONT_CAMPAIGN_BANNERS,
  DEFAULT_STOREFRONT_HERO_BANNERS,
  DEFAULT_STOREFRONT_MINI_BANNERS,
} from '@repo/shared/core';
import { PrismaService } from 'app/database/prisma/prisma.service';
import {
  DEFAULT_STOREFRONT_SETTING,
  DEFAULT_STOREFRONT_SETTING_ID,
  HOMEPAGE_PRODUCT_SECTION_INCLUDE,
} from '../constants/storefront-setting.constants';
import {
  hasCampaignBanners,
  hasHeroBanners,
  hasMiniBanners,
} from '../utils/storefront-setting.utils';

@Injectable()
export class StorefrontSettingReaderService {
  constructor(private readonly prisma: PrismaService) {}

  async getSetting() {
    const setting = await this.prisma.storefrontSetting.findUnique({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      include: HOMEPAGE_PRODUCT_SECTION_INCLUDE,
    });

    if (!setting) {
      return {
        ...DEFAULT_STOREFRONT_SETTING,
        homepage_product_sections: DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
      };
    }

    return {
      ...setting,
      hero_banners: hasHeroBanners(setting.hero_banners)
        ? setting.hero_banners
        : DEFAULT_STOREFRONT_HERO_BANNERS,
      campaign_banners: hasCampaignBanners(setting.campaign_banners)
        ? setting.campaign_banners
        : DEFAULT_STOREFRONT_CAMPAIGN_BANNERS,
      mini_banners: hasMiniBanners(setting.mini_banners)
        ? setting.mini_banners
        : DEFAULT_STOREFRONT_MINI_BANNERS,
      homepage_product_sections: setting.homepage_product_sections.map(
        ({ pinned_products, excluded_products, category, ...section }) => ({
          ...section,
          category: category
            ? {
                id: category.id,
                name: category.name,
                slug: category.slug,
                is_active: category.is_active,
                is_deleted: category.is_deleted,
                parent_slug: category.parent?.slug ?? null,
              }
            : null,
          pinned_product_ids: pinned_products.map(
            ({ product_id }) => product_id,
          ),
          excluded_product_ids: excluded_products.map(
            ({ product_id }) => product_id,
          ),
        }),
      ),
    };
  }
}
