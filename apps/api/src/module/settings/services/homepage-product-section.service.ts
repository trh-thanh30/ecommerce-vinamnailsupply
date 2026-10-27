import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ProductService } from 'app/module/product/product.service';
import type { ProductPricingUser } from 'app/module/product/use-cases/product-business-rules';
import type {
  CreateHomepageProductSectionDto,
  PreviewHomepageProductSectionDto,
  ReorderHomepageProductSectionsDto,
  ReplaceHomepageProductSectionPinsDto,
  UpdateHomepageProductSectionDto,
  UpdateHomepageProductSectionSourceDto,
  UpdateStorefrontSettingDto,
} from '../dto/storefront-setting.dto';
import { StorefrontCacheService } from './storefront-cache.service';
import {
  DEFAULT_STOREFRONT_SETTING_ID,
  MAX_HOMEPAGE_PRODUCT_SECTIONS,
} from '../constants/storefront-setting.constants';
import { getLegacyLimitField } from '../utils/storefront-setting.utils';

@Injectable()
export class HomepageProductSectionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly productService: ProductService,
    private readonly cache: StorefrontCacheService,
  ) {}

  async update(sectionId: string, dto: UpdateHomepageProductSectionDto) {
    const section = await this.prisma.homepageProductSection.findFirst({
      where: {
        id: sectionId,
        storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
      },
      select: {
        id: true,
        fallback_strategy: true,
        product_limit: true,
        _count: { select: { pinned_products: true } },
      },
    });
    if (!section) throw new NotFoundError('Homepage product section not found');
    if (
      dto.product_limit !== undefined &&
      dto.product_limit < section._count.pinned_products
    ) {
      throw new BadRequestError(
        'Product limit cannot be lower than the number of pinned products',
      );
    }

    const updatedSection = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.homepageProductSection.update({
        where: { id: section.id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.product_limit !== undefined
            ? { product_limit: dto.product_limit }
            : {}),
          ...(dto.is_active !== undefined ? { is_active: dto.is_active } : {}),
        },
        include: this.pinsInclude(),
      });
      const legacyLimitField = getLegacyLimitField(section.fallback_strategy);
      if (dto.product_limit !== undefined && legacyLimitField) {
        await tx.storefrontSetting.update({
          where: { id: DEFAULT_STOREFRONT_SETTING_ID },
          data: { [legacyLimitField]: dto.product_limit },
        });
      }
      return updated;
    });

    await this.cache.invalidate();
    return this.withPinnedIds(updatedSection);
  }

  async create(dto: CreateHomepageProductSectionDto) {
    const sectionCount = await this.prisma.homepageProductSection.count({
      where: { storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID },
    });
    if (sectionCount >= MAX_HOMEPAGE_PRODUCT_SECTIONS) {
      throw new BadRequestError(
        `A maximum of ${MAX_HOMEPAGE_PRODUCT_SECTIONS} homepage sections is allowed`,
      );
    }
    if (dto.selection_mode === 'CATEGORY') {
      await this.ensureCategoryAvailable(dto.category_id);
    }
    await this.ensureProductsAvailable(dto.pinned_product_ids);
    this.ensurePinsFitLimit(dto.pinned_product_ids, dto.product_limit);

    const lastSection = await this.prisma.homepageProductSection.findFirst({
      where: { storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID },
      orderBy: { position: 'desc' },
      select: { position: true },
    });
    const id = randomUUID();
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
        pinned_products: {
          create: dto.pinned_product_ids.map((productId, position) => ({
            product_id: productId,
            position,
          })),
        },
      },
      include: this.pinsInclude(),
    });
    await this.cache.invalidate();
    return this.withPinnedIds(createdSection);
  }

  async delete(sectionId: string) {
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
    await this.cache.invalidate();
    return { id: section.id };
  }

  async reorder(dto: ReorderHomepageProductSectionsDto) {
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
    await this.cache.invalidate();
    return { section_ids: dto.section_ids };
  }

  async replacePins(
    sectionId: string,
    dto: ReplaceHomepageProductSectionPinsDto,
  ) {
    const section = await this.prisma.homepageProductSection.findFirst({
      where: {
        id: sectionId,
        storefront_setting_id: DEFAULT_STOREFRONT_SETTING_ID,
      },
      select: { id: true, product_limit: true },
    });
    if (!section) throw new NotFoundError('Homepage product section not found');
    await this.ensureProductsAvailable(dto.pinned_product_ids);
    this.ensurePinsFitLimit(dto.pinned_product_ids, section.product_limit);

    const updatedSection = await this.prisma.$transaction(async (tx) => {
      await tx.homepageProductSectionPinnedProduct.deleteMany({
        where: { section_id: section.id },
      });
      if (dto.pinned_product_ids.length > 0) {
        await tx.homepageProductSectionPinnedProduct.createMany({
          data: dto.pinned_product_ids.map((productId, position) => ({
            section_id: section.id,
            product_id: productId,
            position,
          })),
        });
      }
      return tx.homepageProductSection.update({
        where: { id: section.id },
        data: { updated_at: new Date() },
        include: this.pinsInclude(),
      });
    });
    await this.cache.invalidate();
    return this.withPinnedIds(updatedSection);
  }

  async updateSource(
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
    if (!section) throw new NotFoundError('Homepage product section not found');
    if (
      section.fallback_strategy === 'NONE' &&
      dto.selection_mode === 'DEFAULT_ALGORITHM'
    ) {
      throw new BadRequestError(
        'Custom homepage sections must use manual or category products',
      );
    }
    if (dto.selection_mode === 'CATEGORY') {
      await this.ensureCategoryAvailable(dto.category_id);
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
          : { selection_mode: dto.selection_mode, category_id: null },
      include: this.pinsInclude(),
    });
    await this.cache.invalidate();
    return this.withPinnedIds(updatedSection);
  }

  async preview(
    dto: PreviewHomepageProductSectionDto,
    pricingUser?: ProductPricingUser | null,
  ) {
    this.ensurePinsFitLimit(dto.pinned_product_ids, dto.product_limit);
    await this.ensureProductsAvailable(dto.pinned_product_ids);
    const category =
      dto.selection_mode === 'CATEGORY'
        ? await this.ensureCategoryAvailable(dto.category_id)
        : null;
    return this.productService.resolveHomepageProductSection(
      {
        selection_mode: dto.selection_mode,
        fallback_strategy: dto.fallback_strategy,
        category_id:
          dto.selection_mode === 'CATEGORY' ? (dto.category_id ?? null) : null,
        category_sort: dto.category_sort,
        include_descendants: dto.include_descendants,
        product_limit: dto.product_limit,
        pinned_product_ids: dto.pinned_product_ids,
        category: category
          ? { ...category, parent_slug: category.parent?.slug ?? null }
          : null,
      },
      pricingUser,
    );
  }

  async syncLegacyLimits(dto: UpdateStorefrontSettingDto): Promise<void> {
    const updates = [
      { key: 'best-sellers', product_limit: dto.home_best_sellers_limit },
      { key: 'latest-products', product_limit: dto.home_latest_products_limit },
      { key: 'most-viewed', product_limit: dto.home_most_viewed_limit },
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

  private async ensureCategoryAvailable(categoryId?: string | null) {
    if (!categoryId) throw new BadRequestError('Select a category');
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, is_active: true, is_deleted: false },
      select: {
        id: true,
        name: true,
        slug: true,
        is_active: true,
        is_deleted: true,
        parent: { select: { slug: true } },
      },
    });
    if (!category) {
      throw new BadRequestError('Selected category is unavailable');
    }
    return category;
  }

  private async ensureProductsAvailable(productIds: string[]) {
    if (productIds.length === 0) return;
    const count = await this.prisma.product.count({
      where: { id: { in: productIds }, is_deleted: false },
    });
    if (count !== productIds.length) {
      throw new BadRequestError('One or more selected products do not exist');
    }
  }

  private ensurePinsFitLimit(productIds: string[], limit: number): void {
    if (productIds.length > limit) {
      throw new BadRequestError(
        'Pinned products cannot exceed the section product limit',
      );
    }
  }

  private pinsInclude() {
    return {
      pinned_products: {
        orderBy: { position: 'asc' as const },
        select: { product_id: true },
      },
    };
  }

  private withPinnedIds<
    T extends { pinned_products: { product_id: string }[] },
  >(section: T) {
    const { pinned_products, ...result } = section;
    return {
      ...result,
      pinned_product_ids: pinned_products.map(({ product_id }) => product_id),
    };
  }
}
