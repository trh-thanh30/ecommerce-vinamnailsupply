import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ProductRepository } from '../repositories/product.repository';
import { ProductPricingUser, serializeProduct } from './product-business-rules';
import {
  ProductFeedSortDirection,
  ProductFeedSortField,
  buildProductFeedContinuation,
  createProductFeedQueryHash,
  decodeProductFeedCursor,
  encodeProductFeedCursor,
} from './product-feed-cursor';
import {
  omitProductPriceRangeFilter,
  resolveProductListWhere,
} from './product-list-query';

@Injectable()
export class ListProductFeedUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(
    query: { where: Record<string, unknown>; take: number },
    options: {
      cursor?: string;
      sortBy: ProductFeedSortField;
      direction: ProductFeedSortDirection;
    },
    currentUser?: ProductPricingUser | null,
  ) {
    const finalWhere = await resolveProductListWhere(
      this.productRepository,
      query.where,
      currentUser,
    );
    const limit = Math.min(Math.max(Math.trunc(query.take) || 1, 1), 50);
    const queryHash = createProductFeedQueryHash({
      where: finalWhere,
      sortBy: options.sortBy,
      direction: options.direction,
    });

    const decodedCursor = options.cursor
      ? decodeProductFeedCursor(options.cursor)
      : undefined;
    if (
      decodedCursor &&
      (decodedCursor.sortBy !== options.sortBy ||
        decodedCursor.direction !== options.direction ||
        decodedCursor.queryHash !== queryHash)
    ) {
      throw new UnprocessableEntityException('Invalid cursor');
    }

    const continuation = decodedCursor
      ? buildProductFeedContinuation(decodedCursor)
      : undefined;
    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      options.sortBy === 'sold_count'
        ? [
            { sold_count: options.direction },
            { view_count: options.direction },
            { id: options.direction },
          ]
        : [{ [options.sortBy]: options.direction }, { id: options.direction }];
    const [rows, total] = await this.productRepository.listFeed({
      where: finalWhere,
      continuation,
      take: limit + 1,
      orderBy,
    });
    const hasNextPage = rows.length > limit;
    const pageRows = rows.slice(0, limit);
    const lastProduct = pageRows.at(-1);
    const nextCursor =
      hasNextPage && lastProduct
        ? encodeProductFeedCursor({
            v: 1,
            sortBy: options.sortBy,
            direction: options.direction,
            value: this.getCursorValue(lastProduct, options.sortBy),
            ...(options.sortBy === 'sold_count'
              ? { viewCount: Number(lastProduct.view_count) }
              : {}),
            id: lastProduct.id,
            queryHash,
          })
        : null;

    const priceRangeAggregate =
      await this.productRepository.aggregatePriceRange(
        omitProductPriceRangeFilter(finalWhere),
      );
    const maxPrice = Number(priceRangeAggregate._max.base_price ?? 0);

    return {
      data: pageRows.map((product) =>
        serializeProduct(product, currentUser?.customer_tier),
      ),
      pagination: {
        limit,
        total,
        nextCursor,
        hasNextPage,
      },
      meta: {
        priceRange: {
          min: 0,
          max: Math.ceil(maxPrice),
        },
      },
    };
  }

  private getCursorValue(
    product: Record<string, unknown>,
    sortBy: ProductFeedSortField,
  ): string | number {
    const value = product[sortBy];
    if (sortBy === 'created_at') return (value as Date).toISOString();
    if (sortBy === 'sold_count' || sortBy === 'view_count') {
      return Number(value);
    }
    return String(value);
  }
}
