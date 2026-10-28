import { Injectable } from '@nestjs/common';
import { BadRequestError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ProductService } from 'app/module/product/product.service';
import type { ProductPricingUser } from 'app/module/product/use-cases/product-business-rules';
import { DEFAULT_STOREFRONT_SETTING_ID } from '../constants/storefront-setting.constants';
import type {
  PreviewHomepageProductSectionDto,
  UpdateStorefrontSettingDto,
} from '../dto/storefront-setting.dto';

@Injectable()
export class HomepageProductSectionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly productService: ProductService,
  ) {}

  async preview(
    dto: PreviewHomepageProductSectionDto,
    pricingUser?: ProductPricingUser | null,
  ) {
    this.ensurePinsFitLimit(dto.pinned_product_ids, dto.product_limit);
    this.ensureProductsDoNotOverlap(
      dto.pinned_product_ids,
      dto.excluded_product_ids,
    );
    await this.ensureProductsAvailable([
      ...dto.pinned_product_ids,
      ...dto.excluded_product_ids,
    ]);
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
        excluded_product_ids: dto.excluded_product_ids,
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

  private ensureProductsDoNotOverlap(
    pinnedProductIds: string[],
    excludedProductIds: string[],
  ): void {
    const excluded = new Set(excludedProductIds);
    if (pinnedProductIds.some((productId) => excluded.has(productId))) {
      throw new BadRequestError('A product cannot be both manual and excluded');
    }
  }
}
