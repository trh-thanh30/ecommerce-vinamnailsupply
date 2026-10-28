import { Injectable } from '@nestjs/common';
import type { User } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import type { ProductPricingUser } from 'app/module/product/use-cases/product-business-rules';
import type {
  CreateHomepageProductSectionDto,
  PreviewHomepageProductSectionDto,
  ReorderHomepageProductSectionsDto,
  ReplaceHomepageProductSectionPinsDto,
  SaveStorefrontHomepageDto,
  UpdateHomepageProductSectionDto,
  UpdateHomepageProductSectionSourceDto,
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

export {
  DEFAULT_STOREFRONT_SETTING,
  DEFAULT_STOREFRONT_SETTING_ID,
} from '../constants/storefront-setting.constants';

/** Keeps the existing API while delegating behavior to focused services. */
@Injectable()
export class StorefrontSettingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reader: StorefrontSettingReaderService,
    private readonly homepage: StorefrontHomepageService,
    private readonly sections: HomepageProductSectionService,
    private readonly banners: StorefrontBannerService,
    private readonly homepageEditor: StorefrontHomepageEditorService,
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
    return this.reader.getSetting();
  }

  saveHomepage(dto: SaveStorefrontHomepageDto) {
    return this.homepageEditor.save(dto);
  }

  updateHeroBanners(dto: UpdateStorefrontHeroBannersDto) {
    return this.banners.updateHeroBanners(dto);
  }

  uploadHeroBannerImage(user: User, file: Express.Multer.File) {
    return this.banners.uploadHeroBannerImage(user, file);
  }

  updateHomepageProductSection(
    sectionId: string,
    dto: UpdateHomepageProductSectionDto,
  ) {
    return this.sections.update(sectionId, dto);
  }

  createHomepageProductSection(dto: CreateHomepageProductSectionDto) {
    return this.sections.create(dto);
  }

  deleteHomepageProductSection(sectionId: string) {
    return this.sections.delete(sectionId);
  }

  reorderHomepageProductSections(dto: ReorderHomepageProductSectionsDto) {
    return this.sections.reorder(dto);
  }

  replaceHomepageProductSectionPins(
    sectionId: string,
    dto: ReplaceHomepageProductSectionPinsDto,
  ) {
    return this.sections.replacePins(sectionId, dto);
  }

  updateHomepageProductSectionSource(
    sectionId: string,
    dto: UpdateHomepageProductSectionSourceDto,
  ) {
    return this.sections.updateSource(sectionId, dto);
  }

  previewHomepageProductSection(
    dto: PreviewHomepageProductSectionDto,
    pricingUser?: ProductPricingUser | null,
  ) {
    return this.sections.preview(dto, pricingUser);
  }
}
