import { Injectable, Logger } from '@nestjs/common';
import { asset_type, customer_tier, Prisma, type User } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import {
  DEFAULT_STOREFRONT_CAMPAIGN_BANNERS,
  DEFAULT_STOREFRONT_FOOTER_CONFIG,
  DEFAULT_STOREFRONT_HERO_BANNERS,
  DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
  DEFAULT_STOREFRONT_MINI_BANNERS,
  DEFAULT_STOREFRONT_SETTING_VALUES,
  type StorefrontCampaignBanner,
  type StorefrontFooterConfig,
  type StorefrontHeroBanner,
  type StorefrontHomepageData,
  type StorefrontSetting,
  type StorefrontMiniBanner,
} from '@repo/shared/core';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { RedisService } from 'app/database/redis/redis.service';
import { AssetsService } from 'app/module/assets/assets.service';
import { AssetAccessTypeDto } from 'app/module/assets/dto/upload-asset.dto';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { ProductService } from 'app/module/product/product.service';
import type { ProductPricingUser } from 'app/module/product/use-cases/product-business-rules';
import {
  CreateHomepageProductSectionDto,
  ReorderHomepageProductSectionsDto,
  ReplaceHomepageProductSectionProductsDto,
  UpdateHomepageProductSectionSourceDto,
  UpdateHomepageProductSectionDto,
  UpdateStorefrontHeroBannersDto,
  UpdateStorefrontSettingDto,
} from './dto/storefront-setting.dto';

export const DEFAULT_STOREFRONT_SETTING_ID = 'default';
const STOREFRONT_BANNER_FOLDER = 'storefront-banners';
const CAMPAIGN_BANNER_COUNT = 2;
const MINI_BANNER_COUNT = 3;
const MAX_HOMEPAGE_PRODUCT_SECTIONS = 12;
const STOREFRONT_HOMEPAGE_CACHE_TTL_SECONDS = 120;
const STOREFRONT_HOMEPAGE_CACHE_PREFIX = 'storefront:homepage:v1';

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

const DEFAULT_HOMEPAGE_PRODUCT_SECTION_CREATE_DATA =
  DEFAULT_HOMEPAGE_PRODUCT_SECTIONS.map((section) => ({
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

const HOMEPAGE_PRODUCT_SECTION_INCLUDE = {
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
      selected_products: {
        orderBy: { position: 'asc' as const },
        select: { product_id: true },
      },
    },
  },
};

type StorefrontSettingPayload = {
  home_best_sellers_limit?: number;
  home_latest_products_limit?: number;
  home_most_viewed_limit?: number;
  header_category_ids?: string[];
  hero_banners?: Prisma.InputJsonValue;
  campaign_banners?: Prisma.InputJsonValue;
  mini_banners?: Prisma.InputJsonValue;
  footer_config?: Prisma.InputJsonValue;
};

@Injectable()
export class StorefrontSettingService {
  private readonly logger = new Logger(StorefrontSettingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly assetsService: AssetsService,
    private readonly productService: ProductService,
    private readonly redisService: RedisService,
  ) {}

  async getHomepage(
    pricingUser?: ProductPricingUser | null,
  ): Promise<StorefrontHomepageData> {
    const cacheKey = this.getHomepageCacheKey(pricingUser?.customer_tier);

    try {
      const cached = await this.redisService.get(cacheKey);
      if (cached) return JSON.parse(cached) as StorefrontHomepageData;
    } catch (error) {
      this.logger.warn(
        `Unable to read storefront homepage cache: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    // Prisma JSON/Decimal fields are serialized by Nest before crossing the HTTP
    // boundary. Keep the public aggregate response aligned with the shared API
    // contract while getSetting() retains its inferred persistence-layer type.
    const setting = (await this.getSetting()) as unknown as StorefrontSetting;
    const visibleSections = setting.homepage_product_sections
      .filter(
        (section) =>
          section.is_active &&
          (section.selection_mode !== 'CATEGORY' ||
            (Boolean(section.category_id) &&
              section.category?.is_active !== false &&
              section.category?.is_deleted !== true)),
      )
      .sort((left, right) => left.position - right.position);
    const productSections = await Promise.all(
      visibleSections.map(async (section) => ({
        section,
        products: (await this.productService.findHomepageSectionProducts(
          section,
          pricingUser,
        )) as unknown as StorefrontHomepageData['product_sections'][number]['products'],
      })),
    );
    const result: StorefrontHomepageData = {
      setting,
      product_sections: productSections,
    };

    try {
      await this.redisService.set(
        cacheKey,
        JSON.stringify(result),
        STOREFRONT_HOMEPAGE_CACHE_TTL_SECONDS,
      );
    } catch (error) {
      this.logger.warn(
        `Unable to write storefront homepage cache: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    return result;
  }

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

    const hasHeroBanners = this.hasHeroBanners(setting.hero_banners);
    const hasCampaignBanners = this.hasCampaignBanners(
      setting.campaign_banners,
    );
    const hasMiniBanners = this.hasMiniBanners(setting.mini_banners);

    return {
      ...setting,
      hero_banners: hasHeroBanners
        ? setting.hero_banners
        : DEFAULT_STOREFRONT_HERO_BANNERS,
      campaign_banners: hasCampaignBanners
        ? setting.campaign_banners
        : DEFAULT_STOREFRONT_CAMPAIGN_BANNERS,
      mini_banners: hasMiniBanners
        ? setting.mini_banners
        : DEFAULT_STOREFRONT_MINI_BANNERS,
      homepage_product_sections: setting.homepage_product_sections.map(
        ({ selected_products, category, ...section }) => ({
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
          selected_product_ids: selected_products.map(
            ({ product_id }) => product_id,
          ),
        }),
      ),
    };
  }

  async updateSetting(dto: UpdateStorefrontSettingDto) {
    const current =
      dto.hero_banners || dto.campaign_banners || dto.mini_banners
        ? await this.getSetting()
        : null;
    const payload = this.normalizePayload(dto);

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

    await this.syncLegacyHomepageProductLimits(dto);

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

    return this.getSetting();
  }

  async updateHeroBanners(dto: UpdateStorefrontHeroBannersDto) {
    const current = await this.getSetting();
    const hero_banners = this.normalizeHeroBanners(dto.hero_banners);

    await this.prisma.storefrontSetting.upsert({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      create: {
        ...DEFAULT_STOREFRONT_SETTING,
        hero_banners: hero_banners,
        homepage_product_sections: {
          create: DEFAULT_HOMEPAGE_PRODUCT_SECTION_CREATE_DATA,
        },
      },
      update: {
        hero_banners: hero_banners,
      },
    });

    await this.deleteRemovedBannerAssets(current.hero_banners, hero_banners);

    return this.getSetting();
  }

  async updateHomepageProductSection(
    sectionId: string,
    dto: UpdateHomepageProductSectionDto,
  ) {
    const section = await this.prisma.homepageProductSection.findFirst({
      where: {
        id: sectionId,
        storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
      },
      select: {
        id: true,
        fallback_strategy: true,
      },
    });

    if (!section) {
      throw new NotFoundError('Homepage product section not found');
    }

    const data = {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.product_limit !== undefined
        ? { product_limit: dto.product_limit }
        : {}),
      ...(dto.is_active !== undefined ? { is_active: dto.is_active } : {}),
    };

    const updatedSection = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.homepageProductSection.update({
        where: { id: section.id },
        data,
        include: {
          selected_products: {
            orderBy: { position: 'asc' },
            select: { product_id: true },
          },
        },
      });

      const legacyLimitField = this.getLegacyLimitField(
        section.fallback_strategy,
      );
      if (dto.product_limit !== undefined && legacyLimitField) {
        await tx.storefrontSetting.update({
          where: { id: DEFAULT_STOREFRONT_SETTING_ID },
          data: { [legacyLimitField]: dto.product_limit },
        });
      }

      return updated;
    });

    await this.revalidateStorefrontSettingCache();

    const { selected_products, ...result } = updatedSection;
    return {
      ...result,
      selected_product_ids: selected_products.map(
        ({ product_id }) => product_id,
      ),
    };
  }

  async createHomepageProductSection(dto: CreateHomepageProductSectionDto) {
    const sectionCount = await this.prisma.homepageProductSection.count({
      where: { storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID },
    });

    if (sectionCount >= MAX_HOMEPAGE_PRODUCT_SECTIONS) {
      throw new BadRequestError(
        `A maximum of ${MAX_HOMEPAGE_PRODUCT_SECTIONS} homepage sections is allowed`,
      );
    }

    if (dto.selection_mode === 'CATEGORY') {
      await this.ensureHomepageCategoryIsAvailable(dto.category_id);
    } else {
      await this.ensureHomepageProductsAreAvailable(dto.selected_product_ids);
    }

    const lastSection = await this.prisma.homepageProductSection.findFirst({
      where: { storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    const id = randomUUID();
    const selectedProductIds =
      dto.selection_mode === 'MANUAL' ? dto.selected_product_ids : [];

    const createdSection = await this.prisma.homepageProductSection.create({
      data: {
        id,
        storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
        key: `custom-${id}`,
        title: dto.title.trim(),
        selection_mode: dto.selection_mode,
        fallback_strategy: 'NONE',
        category_id: dto.selection_mode === 'CATEGORY' ? dto.category_id : null,
        category_sort: dto.category_sort,
        include_descendants: dto.include_descendants,
        product_limit: dto.product_limit,
        is_active: dto.is_active,
        position: (lastSection?.position ?? -1) + 1,
        selected_products: {
          create: selectedProductIds.map((productId, position) => ({
            product_id: productId,
            position,
          })),
        },
      },
      include: {
        selected_products: {
          orderBy: { position: 'asc' },
          select: { product_id: true },
        },
      },
    });

    await this.revalidateStorefrontSettingCache();

    const { selected_products, ...result } = createdSection;
    return {
      ...result,
      selected_product_ids: selected_products.map(
        ({ product_id }) => product_id,
      ),
    };
  }

  async deleteHomepageProductSection(sectionId: string) {
    const section = await this.prisma.homepageProductSection.findFirst({
      where: {
        id: sectionId,
        storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
        fallback_strategy: 'NONE',
      },
      select: { id: true },
    });

    if (!section) {
      throw new NotFoundError('Custom homepage product section not found');
    }

    await this.prisma.homepageProductSection.delete({
      where: { id: section.id },
    });
    await this.revalidateStorefrontSettingCache();

    return { id: section.id };
  }

  async reorderHomepageProductSections(dto: ReorderHomepageProductSectionsDto) {
    const sections = await this.prisma.homepageProductSection.findMany({
      where: { storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID },
      select: { id: true },
    });
    const existingIds = new Set(sections.map(({ id }) => id));

    if (
      sections.length !== dto.section_ids.length ||
      dto.section_ids.some((id) => !existingIds.has(id))
    ) {
      throw new BadRequestError(
        'Section order must contain every homepage section exactly once',
      );
    }

    await this.prisma.$transaction(
      dto.section_ids.map((id, position) =>
        this.prisma.homepageProductSection.update({
          where: { id },
          data: { position },
        }),
      ),
    );
    await this.revalidateStorefrontSettingCache();

    return { section_ids: dto.section_ids };
  }

  async replaceHomepageProductSectionProducts(
    sectionId: string,
    dto: ReplaceHomepageProductSectionProductsDto,
  ) {
    const section = await this.prisma.homepageProductSection.findFirst({
      where: {
        id: sectionId,
        storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
      },
      select: { id: true, fallback_strategy: true },
    });

    if (!section) {
      throw new NotFoundError('Homepage product section not found');
    }

    await this.ensureHomepageProductsAreAvailable(dto.product_ids);

    const updatedSection = await this.prisma.$transaction(async (tx) => {
      await tx.homepageProductSectionProduct.deleteMany({
        where: { section_id: section.id },
      });

      if (dto.product_ids.length > 0) {
        await tx.homepageProductSectionProduct.createMany({
          data: dto.product_ids.map((productId, position) => ({
            section_id: section.id,
            product_id: productId,
            position,
          })),
        });
      }

      return tx.homepageProductSection.update({
        where: { id: section.id },
        data: {
          selection_mode:
            dto.product_ids.length > 0 || section.fallback_strategy === 'NONE'
              ? 'MANUAL'
              : 'DEFAULT_ALGORITHM',
          category_id: null,
        },
        include: {
          selected_products: {
            orderBy: { position: 'asc' },
            select: { product_id: true },
          },
        },
      });
    });

    await this.revalidateStorefrontSettingCache();

    const { selected_products, ...result } = updatedSection;
    return {
      ...result,
      selected_product_ids: selected_products.map(
        ({ product_id }) => product_id,
      ),
    };
  }

  async updateHomepageProductSectionSource(
    sectionId: string,
    dto: UpdateHomepageProductSectionSourceDto,
  ) {
    const section = await this.prisma.homepageProductSection.findFirst({
      where: {
        id: sectionId,
        storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
      },
      select: { id: true, fallback_strategy: true },
    });

    if (!section) {
      throw new NotFoundError('Homepage product section not found');
    }

    if (
      section.fallback_strategy === 'NONE' &&
      dto.selection_mode === 'DEFAULT_ALGORITHM'
    ) {
      throw new BadRequestError(
        'Custom homepage sections must use manual or category products',
      );
    }

    if (dto.selection_mode === 'CATEGORY') {
      await this.ensureHomepageCategoryIsAvailable(dto.category_id);
    }

    const updatedSection = await this.prisma.homepageProductSection.update({
      where: { id: section.id },
      data:
        dto.selection_mode === 'CATEGORY'
          ? {
              selection_mode: 'CATEGORY',
              category_id: dto.category_id,
              category_sort: dto.category_sort,
              include_descendants: dto.include_descendants,
            }
          : {
              selection_mode: 'DEFAULT_ALGORITHM',
              category_id: null,
            },
      include: {
        selected_products: {
          orderBy: { position: 'asc' },
          select: { product_id: true },
        },
      },
    });

    await this.revalidateStorefrontSettingCache();

    const { selected_products, ...result } = updatedSection;
    return {
      ...result,
      selected_product_ids: selected_products.map(
        ({ product_id }) => product_id,
      ),
    };
  }

  private async ensureHomepageCategoryIsAvailable(categoryId?: string | null) {
    if (!categoryId) {
      throw new BadRequestError('Select a category');
    }

    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        is_active: true,
        is_deleted: false,
      },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestError('Selected category is unavailable');
    }
  }

  private async ensureHomepageProductsAreAvailable(productIds: string[]) {
    if (productIds.length === 0) return;

    const availableProductCount = await this.prisma.product.count({
      where: {
        id: { in: productIds },
        is_deleted: false,
      },
    });

    if (availableProductCount !== productIds.length) {
      throw new BadRequestError('One or more selected products do not exist');
    }
  }

  private async syncLegacyHomepageProductLimits(
    dto: UpdateStorefrontSettingDto,
  ): Promise<void> {
    const updates = [
      {
        key: 'best-sellers',
        product_limit: dto.home_best_sellers_limit,
      },
      {
        key: 'latest-products',
        product_limit: dto.home_latest_products_limit,
      },
      {
        key: 'most-viewed',
        product_limit: dto.home_most_viewed_limit,
      },
    ].filter(
      (update): update is { key: string; product_limit: number } =>
        update.product_limit !== undefined,
    );

    await Promise.all(
      updates.map((update) =>
        this.prisma.homepageProductSection.updateMany({
          where: {
            storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
            key: update.key,
          },
          data: { product_limit: update.product_limit },
        }),
      ),
    );
  }

  private getLegacyLimitField(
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

  private async revalidateStorefrontSettingCache(): Promise<void> {
    await this.clearHomepageCache();

    const storefrontUrl = process.env.FRONTEND_URL?.replace(/\/$/, '');
    const secret = process.env.STOREFRONT_REVALIDATION_SECRET;

    if (!storefrontUrl || !secret) {
      this.logger.warn(
        'Storefront cache revalidation skipped because its URL or secret is not configured',
      );
      return;
    }

    try {
      const response = await fetch(
        `${storefrontUrl}/api/revalidate/storefront-setting`,
        {
          method: 'POST',
          headers: { 'x-storefront-revalidation-secret': secret },
          signal: AbortSignal.timeout(3000),
        },
      );

      if (!response.ok) {
        throw new Error(`Storefront responded with HTTP ${response.status}`);
      }
    } catch (error) {
      this.logger.warn(
        `Unable to revalidate storefront settings cache: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private getHomepageCacheKey(tier?: customer_tier) {
    return `${STOREFRONT_HOMEPAGE_CACHE_PREFIX}:${tier ?? 'guest'}`;
  }

  private async clearHomepageCache() {
    const keys = [
      this.getHomepageCacheKey(),
      ...Object.values(customer_tier).map((tier) =>
        this.getHomepageCacheKey(tier),
      ),
    ];

    try {
      await Promise.all(keys.map((key) => this.redisService.del(key)));
    } catch (error) {
      this.logger.warn(
        `Unable to clear storefront homepage cache: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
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

    if (dto.home_most_viewed_limit !== undefined) {
      payload.home_most_viewed_limit = dto.home_most_viewed_limit;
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
        is_active: true,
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
        is_active: true,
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
