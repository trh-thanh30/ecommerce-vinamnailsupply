import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { DEFAULT_HOMEPAGE_PRODUCT_SECTIONS } from '@repo/shared/core';
import { BadRequestError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import type {
  SaveHomepageProductSectionDto,
  SaveStorefrontHomepageDto,
} from '../dto/storefront-setting.dto';
import {
  DEFAULT_STOREFRONT_SETTING,
  DEFAULT_STOREFRONT_SETTING_ID,
} from '../constants/storefront-setting.constants';
import { normalizeStorefrontPayload } from '../utils/storefront-setting.utils';
import { StorefrontBannerService } from './storefront-banner.service';
import { StorefrontCacheService } from './storefront-cache.service';
import { StorefrontSettingReaderService } from './storefront-setting-reader.service';

@Injectable()
export class StorefrontHomepageEditorService {
  private readonly logger = new Logger(StorefrontHomepageEditorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly reader: StorefrontSettingReaderService,
    private readonly banners: StorefrontBannerService,
    private readonly cache: StorefrontCacheService,
  ) {}

  async save(dto: SaveStorefrontHomepageDto) {
    const current = await this.reader.getSetting();
    const sections = dto.homepage_product_sections;
    this.validateSectionContract(sections);
    await this.validateReferences(sections);

    const payload = normalizeStorefrontPayload(dto);
    const systemLimits = this.getSystemLimits(sections);

    await this.prisma.$transaction(async (tx) => {
      await tx.storefrontSetting.upsert({
        where: { id: DEFAULT_STOREFRONT_SETTING_ID },
        create: {
          ...DEFAULT_STOREFRONT_SETTING,
          ...payload,
          ...systemLimits,
        },
        update: { ...payload, ...systemLimits },
      });

      await this.reconcileSections(tx, sections);
    });

    await this.deleteRemovedBannerAssets(current, payload);
    await this.cache.invalidate();
    return this.reader.getSetting();
  }

  private validateSectionContract(
    sections: SaveHomepageProductSectionDto[],
  ): void {
    const defaultsById = new Map(
      DEFAULT_HOMEPAGE_PRODUCT_SECTIONS.map((section) => [section.id, section]),
    );

    for (const defaultSection of DEFAULT_HOMEPAGE_PRODUCT_SECTIONS) {
      const submitted = sections.find(({ id }) => id === defaultSection.id);
      if (!submitted) {
        throw new BadRequestError('System homepage sections cannot be removed');
      }
      if (submitted.fallback_strategy !== defaultSection.fallback_strategy) {
        throw new BadRequestError(
          'System homepage section algorithms cannot be changed',
        );
      }
    }

    for (const section of sections) {
      const defaultSection = defaultsById.get(section.id);
      if (section.selection_mode === 'CATEGORY' && !section.category_id) {
        throw new BadRequestError('Select a category');
      }
      if (!defaultSection && section.fallback_strategy !== 'NONE') {
        throw new BadRequestError(
          'Custom homepage sections cannot use a system fallback algorithm',
        );
      }
      if (!defaultSection && section.selection_mode === 'DEFAULT_ALGORITHM') {
        throw new BadRequestError(
          'Custom homepage sections must use manual or category products',
        );
      }
      if (section.pinned_product_ids.length > section.product_limit) {
        throw new BadRequestError(
          'Pinned products cannot exceed the section product limit',
        );
      }
      const excluded = new Set(section.excluded_product_ids);
      if (
        section.pinned_product_ids.some((productId) => excluded.has(productId))
      ) {
        throw new BadRequestError(
          'A product cannot be both manual and excluded',
        );
      }
    }
  }

  private async validateReferences(
    sections: SaveHomepageProductSectionDto[],
  ): Promise<void> {
    const categoryIds = [
      ...new Set(
        sections
          .filter(({ selection_mode }) => selection_mode === 'CATEGORY')
          .map(({ category_id }) => category_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    if (categoryIds.length > 0) {
      const categoryCount = await this.prisma.category.count({
        where: {
          id: { in: categoryIds },
          is_active: true,
          is_deleted: false,
        },
      });
      if (categoryCount !== categoryIds.length) {
        throw new BadRequestError(
          'One or more selected categories are unavailable',
        );
      }
    }

    const productIds = [
      ...new Set(
        sections.flatMap(({ pinned_product_ids, excluded_product_ids }) => [
          ...pinned_product_ids,
          ...excluded_product_ids,
        ]),
      ),
    ];
    if (productIds.length > 0) {
      const productCount = await this.prisma.product.count({
        where: { id: { in: productIds }, is_deleted: false },
      });
      if (productCount !== productIds.length) {
        throw new BadRequestError('One or more selected products do not exist');
      }
    }
  }

  private async reconcileSections(
    tx: Prisma.TransactionClient,
    sections: SaveHomepageProductSectionDto[],
  ): Promise<void> {
    const submittedIds = sections.map(({ id }) => id);
    await tx.homepageProductSection.deleteMany({
      where: {
        storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
        fallback_strategy: 'NONE',
        id: { notIn: submittedIds },
      },
    });

    const defaultsById = new Map(
      DEFAULT_HOMEPAGE_PRODUCT_SECTIONS.map((section) => [section.id, section]),
    );
    for (const [position, section] of sections.entries()) {
      const defaultSection = defaultsById.get(section.id);
      const sectionData = {
        title: section.title.trim(),
        selection_mode: section.selection_mode,
        category_id:
          section.selection_mode === 'CATEGORY' ? section.category_id : null,
        category_sort: section.category_sort,
        include_descendants: section.include_descendants,
        product_limit: section.product_limit,
        is_active: section.is_active,
        position,
      } as const;
      const pinnedProducts = section.pinned_product_ids.map(
        (productId, pinPosition) => ({
          product_id: productId,
          position: pinPosition,
        }),
      );
      const excludedProducts = section.excluded_product_ids.map(
        (productId) => ({ product_id: productId }),
      );

      await tx.homepageProductSection.upsert({
        where: { id: section.id },
        create: {
          id: section.id,
          storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
          key: defaultSection?.key ?? `custom-${section.id}`,
          fallback_strategy: defaultSection?.fallback_strategy ?? 'NONE',
          ...sectionData,
          pinned_products: { create: pinnedProducts },
          excluded_products: { create: excludedProducts },
        },
        update: {
          ...sectionData,
          pinned_products: {
            deleteMany: {},
            create: pinnedProducts,
          },
          excluded_products: {
            deleteMany: {},
            create: excludedProducts,
          },
        },
      });
    }
  }

  private getSystemLimits(sections: SaveHomepageProductSectionDto[]) {
    const limit = (
      fallback: SaveHomepageProductSectionDto['fallback_strategy'],
    ) =>
      sections.find((section) => section.fallback_strategy === fallback)!
        .product_limit;

    return {
      home_best_sellers_limit: limit('BEST_SELLERS'),
      home_latest_products_limit: limit('LATEST_PRODUCTS'),
      home_most_viewed_limit: limit('MOST_VIEWED'),
    };
  }

  private async deleteRemovedBannerAssets(
    current: Awaited<ReturnType<StorefrontSettingReaderService['getSetting']>>,
    payload: ReturnType<typeof normalizeStorefrontPayload>,
  ): Promise<void> {
    const jobs = [
      payload.hero_banners
        ? this.banners.deleteRemovedAssets(
            current.hero_banners,
            payload.hero_banners,
          )
        : null,
      payload.campaign_banners
        ? this.banners.deleteRemovedAssets(
            current.campaign_banners,
            payload.campaign_banners,
          )
        : null,
      payload.mini_banners
        ? this.banners.deleteRemovedAssets(
            current.mini_banners,
            payload.mini_banners,
          )
        : null,
    ].filter((job): job is Promise<void> => job !== null);

    const results = await Promise.allSettled(jobs);
    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.warn(
          `Storefront settings were saved but an obsolete banner could not be deleted: ${
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason)
          }`,
        );
      }
    }
  }
}
