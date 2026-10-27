import { Injectable } from '@nestjs/common';
import { ProductRepository } from '../repositories/product.repository';
import { ProductPricingUser, serializeProduct } from './product-business-rules';
import {
  omitProductPriceRangeFilter,
  resolveProductListWhere,
} from './product-list-query';

@Injectable()
export class ListProductsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy:
        | Record<string, 'asc' | 'desc'>
        | Record<string, 'asc' | 'desc'>[];
    },
    currentUser?: ProductPricingUser | null,
  ) {
    const { where, skip, take, orderBy } = query;
    const finalWhere = await resolveProductListWhere(
      this.productRepository,
      where,
      currentUser,
    );

    const [data, total] = await this.productRepository.list({
      where: finalWhere,
      skip,
      take,
      orderBy: this.withBestSellerTieBreakers(orderBy),
    });
    const priceRangeWhere = omitProductPriceRangeFilter(finalWhere);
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

  private withBestSellerTieBreakers(
    orderBy: Record<string, 'asc' | 'desc'> | Record<string, 'asc' | 'desc'>[],
  ) {
    const primarySort = Array.isArray(orderBy) ? orderBy[0] : orderBy;
    if (!primarySort?.sold_count) return orderBy;

    const direction = primarySort.sold_count;
    return [
      { sold_count: direction },
      { view_count: direction },
      { id: direction },
    ];
  }
}
