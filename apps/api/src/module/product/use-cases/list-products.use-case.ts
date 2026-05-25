import { Injectable } from '@nestjs/common';
import { Prisma, product_status } from '@prisma/client';
import { ProductRepository } from '../repository/product.repository';
import {
  ProductPricingUser,
  canAccessInactiveProducts,
  serializeProduct,
} from './product-business-rules';

@Injectable()
export class ListProductsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  private omitPriceRangeFilter(
    where: Prisma.ProductWhereInput,
  ): Prisma.ProductWhereInput {
    const { base_price: _basePrice, ...rest } = where;
    void _basePrice;
    return rest;
  }

  async execute(
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
    currentUser?: ProductPricingUser | null,
  ) {
    const { where, skip, take, orderBy } = query;
    const canFilterStatus = canAccessInactiveProducts(currentUser);
    const { has_brand, in_stock_only, on_sale, ...baseWhere } = where;

    // If filtering by category_id, expand to include all descendant categories
    let expandedWhere = { ...baseWhere };
    if (typeof baseWhere.category_id === 'string') {
      const allCategoryIds =
        await this.productRepository.findAllDescendantCategoryIds(
          baseWhere.category_id,
        );
      expandedWhere = {
        ...baseWhere,
        category_id: { in: allCategoryIds },
      };
    }

    const existingAnd = expandedWhere.AND;
    delete expandedWhere.AND;

    const andConditions = [
      ...(Array.isArray(existingAnd)
        ? existingAnd
        : existingAnd
          ? [existingAnd]
          : []),
      ...(in_stock_only
        ? [
            {
              OR: [
                { quantity: { gt: 0 } },
                {
                  variants: {
                    some: {
                      is_deleted: false,
                      quantity: { gt: 0 },
                    },
                  },
                },
              ],
            },
          ]
        : []),
      ...(has_brand ? [{ brand_id: { not: null } }] : []),
      ...(on_sale ? [{ sale_price: { not: null } }] : []),
    ];

    const statusFilter =
      canFilterStatus && baseWhere.status
        ? { status: baseWhere.status as product_status }
        : canFilterStatus
          ? {}
          : { status: product_status.ACTIVE };

    const finalWhere: Prisma.ProductWhereInput = {
      ...expandedWhere,
      is_deleted: false,
      ...statusFilter,
      ...(andConditions.length > 0 ? { AND: andConditions } : {}),
    };

    const [data, total] = await this.productRepository.list({
      where: finalWhere,
      skip,
      take,
      orderBy,
    });
    const priceRangeWhere = this.omitPriceRangeFilter(finalWhere);
    const priceRangeAggregate =
      await this.productRepository.aggregatePriceRange(priceRangeWhere);
    const maxPrice = Number(priceRangeAggregate._max.base_price ?? 0);

    return {
      data: data.map((product) =>
        serializeProduct(product, currentUser?.customer_tier),
      ),
      pagination: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
      meta: {
        priceRange: {
          min: 0,
          max: Math.ceil(maxPrice),
        },
      },
    };
  }
}
