import { Injectable } from '@nestjs/common';
import { Prisma, product_status } from '@prisma/client';
import type { HomepageProductSection } from '@repo/shared/core';
import { ProductRepository } from '../repository/product.repository';
import {
  type ProductPricingUser,
  serializeProduct,
} from './product-business-rules';

@Injectable()
export class ListHomepageSectionProductsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(
    section: HomepageProductSection,
    currentUser?: ProductPricingUser | null,
  ) {
    const productIds = section.selected_product_ids.slice(
      0,
      section.product_limit,
    );

    if (section.selection_mode === 'MANUAL' && productIds.length === 0) {
      return [];
    }

    const where: Prisma.ProductWhereInput = {
      is_deleted: false,
      status: product_status.ACTIVE,
    };

    if (section.selection_mode === 'MANUAL') {
      where.id = { in: productIds };
    } else if (section.selection_mode === 'CATEGORY') {
      if (!section.category_id) return [];
      where.category_id = section.include_descendants
        ? {
            in: await this.productRepository.findAllDescendantCategoryIds(
              section.category_id,
            ),
          }
        : section.category_id;
    } else if (section.fallback_strategy === 'NONE') {
      return [];
    }

    const products = await this.productRepository.findHomepageProducts({
      where,
      take: section.product_limit,
      orderBy: this.resolveOrderBy(section),
    });
    const serialized = products.map((product) =>
      serializeProduct(product, currentUser?.customer_tier),
    );

    if (section.selection_mode !== 'MANUAL') return serialized;

    const productById = new Map(
      serialized.map((product) => [product.id, product]),
    );
    return productIds.flatMap((id) => {
      const product = productById.get(id);
      return product ? [product] : [];
    });
  }

  private resolveOrderBy(
    section: HomepageProductSection,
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
