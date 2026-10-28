import { Injectable } from '@nestjs/common';
import type { User } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import type { ProductPricingUser } from 'app/module/product/use-cases/product-business-rules';
import type {
  PreviewHomepageProductSectionDto,
  SaveStorefrontHomepageDto,
  UpdateStorefrontHeroBannersDto,
  UpdateStorefrontSettingDto,
} from '../dto/storefront-setting.dto';
import { HomepageProductSectionService } from './homepage-product-section.service';
import { StorefrontBannerService } from './storefront-banner.service';
import { StorefrontHomepageService } from './storefront-homepage.service';
import {
  DEFAULT_HOMEPAGE_PRODUCT_SECTION_CREATE_DATA,
  DEFAULT_STOREFRONT_SETTING,
  DEFAULT_STOREFRONT_SETTING_ID,
} from '../constants/storefront-setting.constants';
import { StorefrontSettingReaderService } from './storefront-setting-reader.service';
import { normalizeStorefrontPayload } from '../utils/storefront-setting.utils';
import { StorefrontHomepageEditorService } from './storefront-homepage-editor.service';
import { StorefrontCacheService } from './storefront-cache.service';

export {
  DEFAULT_STOREFRONT_SETTING,
  DEFAULT_STOREFRONT_SETTING_ID,
} from '../constants/storefront-setting.constants';

/** Facade for storefront reads, atomic homepage saves, and banner updates. */
@Injectable()
export class StorefrontSettingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reader: StorefrontSettingReaderService,
    private readonly homepage: StorefrontHomepageService,
    private readonly sections: HomepageProductSectionService,
    private readonly banners: StorefrontBannerService,
    private readonly homepageEditor: StorefrontHomepageEditorService,
    private readonly cache: StorefrontCacheService,
  ) {}

  getHomepage(pricingUser?: ProductPricingUser | null) {
    return this.homepage.getHomepage(pricingUser);
  }

  getSetting() {
    return this.reader.getSetting();
  }

  async updateSetting(dto: UpdateStorefrontSettingDto) {
    const current =
      dto.hero_banners || dto.campaign_banners || dto.mini_banners
        ? await this.reader.getSetting()
        : null;
    const payload = normalizeStorefrontPayload(dto);

    await this.prisma.storefrontSetting.upsert({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      create: {
        ...DEFAULT_STOREFRONT_SETTING,
        ...payload,
        homepage_product_sections: {
          create: DEFAULT_HOMEPAGE_PRODUCT_SECTION_CREATE_DATA,
        },
      },
      update: payload,
    });

    await this.sections.syncLegacyLimits(dto);
    if (current && payload.hero_banners) {
      await this.banners.deleteRemovedAssets(
        current.hero_banners,
        payload.hero_banners,
      );
    }
    if (current && payload.campaign_banners) {
      await this.banners.deleteRemovedAssets(
        current.campaign_banners,
        payload.campaign_banners,
      );
    }
    if (current && payload.mini_banners) {
      await this.banners.deleteRemovedAssets(
        current.mini_banners,
        payload.mini_banners,
      );
    }
    await this.cache.invalidate();
    return this.reader.getSetting();
  }

  saveHomepage(dto: SaveStorefrontHomepageDto) {
    return this.homepageEditor.save(dto);
  }

  async updateHeroBanners(dto: UpdateStorefrontHeroBannersDto) {
    const setting = await this.banners.updateHeroBanners(dto);
    await this.cache.invalidate();
    return setting;
  }

  uploadHeroBannerImage(user: User, file: Express.Multer.File) {
    return this.banners.uploadHeroBannerImage(user, file);
  }

  previewHomepageProductSection(
    dto: PreviewHomepageProductSectionDto,
    pricingUser?: ProductPricingUser | null,
  ) {
    return this.sections.preview(dto, pricingUser);
  }
}
