import { Injectable, Optional } from '@nestjs/common';
import { Prisma, product_status } from '@prisma/client';
import type {
  HomepageProductSectionProductOrigin,
  HomepageProductSectionResolution,
  HomepageProductSectionResolutionInput,
  Product,
} from '@repo/shared/core';
import { AssetsService } from '../../assets/assets.service';
import { ProductRepository } from '../repositories/product.repository';
import {
  type ProductPricingUser,
  serializeProduct,
} from './product-business-rules';

@Injectable()
export class ResolveHomepageProductSectionUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    @Optional() private readonly assetsService?: AssetsService,
  ) {}

  async execute(
    section: HomepageProductSectionResolutionInput,
    currentUser?: ProductPricingUser | null,
  ): Promise<HomepageProductSectionResolution> {
    const configuredPinnedIds = section.pinned_product_ids.slice(
      0,
      section.product_limit,
    );
    const pinnedProducts = configuredPinnedIds.length
      ? await this.productRepository.findHomepageProducts({
          where: {
            id: { in: configuredPinnedIds },
            is_deleted: false,
            status: product_status.ACTIVE,
          },
          take: configuredPinnedIds.length,
          orderBy: [{ id: 'asc' }],
        })
      : [];
    const serializedPinnedProducts = pinnedProducts.map((product) =>
      this.serialize(product, currentUser),
    );
    const pinnedProductById = new Map(
      serializedPinnedProducts.map((product) => [product.id, product]),
    );
    const pinnedItems = configuredPinnedIds.flatMap((id) => {
      const product = pinnedProductById.get(id);
      return product ? [{ product, origin: 'PINNED' as const }] : [];
    });
    const unavailablePinnedProductIds = configuredPinnedIds.filter(
      (id) => !pinnedProductById.has(id),
    );
    const remaining = section.product_limit - pinnedItems.length;

    if (
      section.selection_mode === 'MANUAL' ||
      remaining <= 0 ||
      (section.selection_mode === 'DEFAULT_ALGORITHM' &&
        section.fallback_strategy === 'NONE')
    ) {
      return this.attachImagePlaceholders(
        this.buildResolution(
          section,
          pinnedItems,
          [],
          unavailablePinnedProductIds,
        ),
      );
    }

    const omittedProductIds = [
      ...configuredPinnedIds,
      ...section.excluded_product_ids,
    ];
    const where: Prisma.ProductWhereInput = {
      is_deleted: false,
      status: product_status.ACTIVE,
      ...(omittedProductIds.length ? { id: { notIn: omittedProductIds } } : {}),
    };

    if (section.selection_mode === 'CATEGORY') {
      if (!section.category_id) {
        return this.attachImagePlaceholders(
          this.buildResolution(
            section,
            pinnedItems,
            [],
            unavailablePinnedProductIds,
          ),
        );
      }
      where.category_id = section.include_descendants
        ? {
            in: await this.productRepository.findAllDescendantCategoryIds(
              section.category_id,
            ),
          }
        : section.category_id;
    }

    const automaticOrigin: HomepageProductSectionProductOrigin =
      section.selection_mode === 'CATEGORY' ? 'CATEGORY' : 'ALGORITHM';
    const automaticProducts = await this.productRepository.findHomepageProducts(
      {
        where,
        take: remaining,
        orderBy: this.resolveOrderBy(section),
      },
    );
    const automaticItems = automaticProducts.map((product) => ({
      product: this.serialize(product, currentUser),
      origin: automaticOrigin,
    }));

    return this.attachImagePlaceholders(
      this.buildResolution(
        section,
        pinnedItems,
        automaticItems,
        unavailablePinnedProductIds,
      ),
    );
  }

  private async attachImagePlaceholders(
    resolution: HomepageProductSectionResolution,
  ): Promise<HomepageProductSectionResolution> {
    if (!this.assetsService || resolution.items.length === 0) return resolution;

    const products = await this.assetsService.attachImagePlaceholders(
      resolution.items.map(({ product }) => product),
    );

    return {
      ...resolution,
      items: resolution.items.map((item, index) => ({
        ...item,
        product: products[index] ?? item.product,
      })),
    };
  }

  private serialize(
    product: Parameters<typeof serializeProduct>[0],
    currentUser?: ProductPricingUser | null,
  ): Product {
    return serializeProduct(product, currentUser) as unknown as Product;
  }

  private buildResolution(
    section: HomepageProductSectionResolutionInput,
    pinnedItems: HomepageProductSectionResolution['items'],
    automaticItems: HomepageProductSectionResolution['items'],
    unavailablePinnedProductIds: string[],
  ): HomepageProductSectionResolution {
    const items = [...pinnedItems, ...automaticItems];

    return {
      source: {
        mode: section.selection_mode,
        fallback_strategy: section.fallback_strategy,
        category_id: section.category_id,
        category_name: section.category?.name ?? null,
        category_sort: section.category_sort,
        include_descendants: section.include_descendants,
      },
      counts: {
        pinned: pinnedItems.length,
        automatic: automaticItems.length,
        total: items.length,
        limit: section.product_limit,
      },
      unavailable_pinned_product_ids: unavailablePinnedProductIds,
      items,
    };
  }

  private resolveOrderBy(
    section: HomepageProductSectionResolutionInput,
  ): Prisma.ProductOrderByWithRelationInput[] {
    const strategy =
      section.selection_mode === 'CATEGORY'
        ? section.category_sort
        : section.fallback_strategy;

    if (strategy === 'BEST_SELLERS') {
      return [{ sold_count: 'desc' }, { view_count: 'desc' }, { id: 'desc' }];
    }
    if (strategy === 'MOST_VIEWED') {
      return [{ view_count: 'desc' }, { id: 'desc' }];
    }
    return [{ created_at: 'desc' }, { id: 'desc' }];
  }
}
