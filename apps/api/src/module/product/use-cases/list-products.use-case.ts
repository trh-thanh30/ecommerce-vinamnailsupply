import { Injectable, Optional } from '@nestjs/common';
import { AssetsService } from '../../assets/assets.service';
import { ProductRepository } from '../repositories/product.repository';
import { ProductPricingUser, serializeProduct } from './product-business-rules';
import { resolveProductListWhere } from './product-list-query';
import {
  constrainWhereToProductIds,
  filterProductPricingCandidates,
  getEffectivePriceRange,
  getEffectivePriceSortDirection,
  orderProductsByIds,
  resolveProductPricingCandidates,
  sortProductPricingCandidates,
  splitEffectivePriceFilter,
} from '../utils/product-list-pricing.utils';

type ProductListRow = Awaited<
  ReturnType<ProductRepository['findProductsByIdsForList']>
>[number];

@Injectable()
export class ListProductsUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    @Optional() private readonly assetsService?: AssetsService,
  ) {}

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
    const priceSortDirection = getEffectivePriceSortDirection(orderBy);

    let data: ProductListRow[];
    let total: number;

    if (priceSortDirection) {
      const orderedCandidates = sortProductPricingCandidates(
        filteredCandidates,
        priceSortDirection,
      );
      const pageIds = orderedCandidates
        .slice(skip, skip + take)
        .map(({ product }) => product.id);
      const pageProducts =
        await this.productRepository.findProductsByIdsForList(pageIds);

      data = orderProductsByIds(pageProducts, pageIds);
      total = orderedCandidates.length;
    } else {
      const effectiveWhere = priceFilter
        ? constrainWhereToProductIds(
            whereWithoutPrice,
            filteredCandidates.map(({ product }) => product.id),
          )
        : whereWithoutPrice;

      [data, total] = await this.productRepository.list({
        where: effectiveWhere,
        skip,
        take,
        orderBy: this.withBestSellerTieBreakers(orderBy),
      });
    }

    const serializedProducts = data.map((product) =>
      serializeProduct(product, currentUser),
    );

    return {
      data: this.assetsService
        ? await this.assetsService.attachImagePlaceholders(serializedProducts)
        : serializedProducts,
      pagination: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
      meta: {
        priceRange: getEffectivePriceRange(pricingCandidates),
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
