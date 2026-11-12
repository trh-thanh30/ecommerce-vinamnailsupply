import {
  Injectable,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AssetsService } from '../../assets/assets.service';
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
import { resolveProductListWhere } from './product-list-query';
import {
  constrainWhereToProductIds,
  filterProductPricingCandidates,
  getEffectivePriceRange,
  orderProductsByIds,
  resolveProductPricingCandidates,
  sortProductPricingCandidates,
  splitEffectivePriceFilter,
} from '../utils/product-list-pricing.utils';

@Injectable()
export class ListProductFeedUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    @Optional() private readonly assetsService?: AssetsService,
  ) {}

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
    const { whereWithoutPrice, priceFilter } =
      splitEffectivePriceFilter(finalWhere);
    const pricingProducts =
      await this.productRepository.findPricingCandidates(whereWithoutPrice);
    const pricingCandidates = resolveProductPricingCandidates(
      pricingProducts,
      currentUser?.customer_tier,
    );
    const filteredCandidates = filterProductPricingCandidates(
      pricingCandidates,
      priceFilter,
    );
    const effectiveWhere = priceFilter
      ? constrainWhereToProductIds(
          whereWithoutPrice,
          filteredCandidates.map(({ product }) => product.id),
        )
      : whereWithoutPrice;
    const isEffectivePriceSort = options.sortBy === 'base_price';
    const limit = Math.min(Math.max(Math.trunc(query.take) || 1, 1), 50);
    const queryHash = createProductFeedQueryHash({
      where: effectiveWhere,
      sortBy: options.sortBy,
      direction: options.direction,
      ...(isEffectivePriceSort
        ? { customerTier: currentUser?.customer_tier ?? 'PUBLIC' }
        : {}),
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

    if (isEffectivePriceSort) {
      return this.listByEffectivePrice({
        candidates: filteredCandidates,
        decodedCursor,
        direction: options.direction,
        limit,
        queryHash,
        currentUser,
        priceRange: getEffectivePriceRange(pricingCandidates),
      });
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
      where: effectiveWhere,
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

    const serializedProducts = pageRows.map((product) =>
      serializeProduct(product, currentUser),
    );

    return {
      data: await this.attachImagePlaceholders(serializedProducts),
      pagination: {
        limit,
        total,
        nextCursor,
        hasNextPage,
      },
      meta: {
        priceRange: getEffectivePriceRange(pricingCandidates),
      },
    };
  }

  private async listByEffectivePrice(params: {
    candidates: ReturnType<typeof resolveProductPricingCandidates>;
    decodedCursor?: ReturnType<typeof decodeProductFeedCursor>;
    direction: ProductFeedSortDirection;
    limit: number;
    queryHash: string;
    currentUser?: ProductPricingUser | null;
    priceRange: { min: number; max: number };
  }) {
    const orderedCandidates = sortProductPricingCandidates(
      params.candidates,
      params.direction,
    );
    const cursorPrice = params.decodedCursor
      ? Number(params.decodedCursor.value)
      : undefined;
    const candidatesAfterCursor =
      cursorPrice === undefined
        ? orderedCandidates
        : orderedCandidates.filter(({ product, price }) => {
            if (params.direction === 'asc') {
              return (
                price > cursorPrice ||
                (price === cursorPrice && product.id > params.decodedCursor!.id)
              );
            }

            return (
              price < cursorPrice ||
              (price === cursorPrice && product.id < params.decodedCursor!.id)
            );
          });
    const candidatesWithLookahead = candidatesAfterCursor.slice(
      0,
      params.limit + 1,
    );
    const hasNextPage = candidatesWithLookahead.length > params.limit;
    const pageCandidates = candidatesWithLookahead.slice(0, params.limit);
    const pageIds = pageCandidates.map(({ product }) => product.id);
    const rows = await this.productRepository.findProductsByIdsForList(pageIds);
    const pageRows = orderProductsByIds(rows, pageIds);
    const lastCandidate = pageCandidates.at(-1);
    const nextCursor =
      hasNextPage && lastCandidate
        ? encodeProductFeedCursor({
            v: 1,
            sortBy: 'base_price',
            direction: params.direction,
            value: String(lastCandidate.price),
            id: lastCandidate.product.id,
            queryHash: params.queryHash,
          })
        : null;

    const serializedProducts = pageRows.map((product) =>
      serializeProduct(product, params.currentUser),
    );

    return {
      data: await this.attachImagePlaceholders(serializedProducts),
      pagination: {
        limit: params.limit,
        total: orderedCandidates.length,
        nextCursor,
        hasNextPage,
      },
      meta: { priceRange: params.priceRange },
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

  private attachImagePlaceholders<T extends { images: string[] }>(items: T[]) {
    return this.assetsService
      ? this.assetsService.attachImagePlaceholders(items)
      : Promise.resolve(items);
  }
}
