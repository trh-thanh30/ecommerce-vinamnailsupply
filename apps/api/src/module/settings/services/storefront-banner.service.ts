import { Injectable } from '@nestjs/common';
import { asset_type, type User } from '@prisma/client';
import type { StorefrontHeroBanner } from '@repo/shared/core';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AssetsService } from 'app/module/assets/assets.service';
import { AssetAccessTypeDto } from 'app/module/assets/dto/upload-asset.dto';
import type { UpdateStorefrontHeroBannersDto } from '../dto/storefront-setting.dto';
import {
  DEFAULT_HOMEPAGE_PRODUCT_SECTION_CREATE_DATA,
  DEFAULT_STOREFRONT_SETTING,
  DEFAULT_STOREFRONT_SETTING_ID,
  STOREFRONT_BANNER_FOLDER,
} from '../constants/storefront-setting.constants';
import { StorefrontSettingReaderService } from './storefront-setting-reader.service';
import {
  extractBannerImageUrls,
  normalizeHeroBanners,
} from '../utils/storefront-setting.utils';

@Injectable()
export class StorefrontBannerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assetsService: AssetsService,
    private readonly reader: StorefrontSettingReaderService,
  ) {}

  async updateHeroBanners(dto: UpdateStorefrontHeroBannersDto) {
    const current = await this.reader.getSetting();
    const heroBanners = normalizeHeroBanners(
      dto.hero_banners as StorefrontHeroBanner[],
    );

    await this.prisma.storefrontSetting.upsert({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      create: {
        ...DEFAULT_STOREFRONT_SETTING,
        hero_banners: heroBanners,
        homepage_product_sections: {
          create: DEFAULT_HOMEPAGE_PRODUCT_SECTION_CREATE_DATA,
        },
      },
      update: { hero_banners: heroBanners },
    });

    await this.deleteRemovedAssets(current.hero_banners, heroBanners);
    return this.reader.getSetting();
  }

  uploadHeroBannerImage(user: User, file: Express.Multer.File) {
    return this.assetsService.uploadFile(user, file, {
      type: asset_type.BANNER,
      folder: STOREFRONT_BANNER_FOLDER,
      entityType: 'storefront-banner',
      accessType: AssetAccessTypeDto.PUBLIC,
    });
  }

  async deleteRemovedAssets(
    previousBanners: unknown,
    nextBanners: unknown,
  ): Promise<void> {
    const nextUrls = new Set(extractBannerImageUrls(nextBanners));
    const removedUrls = extractBannerImageUrls(previousBanners).filter(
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
}
