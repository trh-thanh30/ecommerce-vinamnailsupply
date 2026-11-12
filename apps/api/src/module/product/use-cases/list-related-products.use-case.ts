import { Injectable, Optional } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { AssetsService } from '../../assets/assets.service';
import { ProductRepository } from '../repositories/product.repository';
import {
  ProductPricingUser,
  canAccessInactiveProducts,
  serializeProduct,
} from './product-business-rules';
import { buildRelatedCategoryBuckets } from './related-product-categories';

const DEFAULT_RELATED_PRODUCT_LIMIT = 20;
const MAX_RELATED_PRODUCT_LIMIT = 40;

@Injectable()
export class ListRelatedProductsUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    @Optional() private readonly assetsService?: AssetsService,
  ) {}

  async execute(
    productId: string,
    limit = DEFAULT_RELATED_PRODUCT_LIMIT,
    currentUser?: ProductPricingUser | null,
  ) {
    const take = Math.min(
      MAX_RELATED_PRODUCT_LIMIT,
      Math.max(1, Math.trunc(limit) || DEFAULT_RELATED_PRODUCT_LIMIT),
    );
    const source = await this.productRepository.findRelatedProductSource(
      productId,
      canAccessInactiveProducts(currentUser),
    );

    if (!source) {
      throw new NotFoundError('Product not found');
    }

    const categories =
      await this.productRepository.findActiveCategoryRelations();
    const categoryBuckets = buildRelatedCategoryBuckets(
      categories,
      source.category_id,
    );
    const products: Awaited<
      ReturnType<ProductRepository['findRelatedProducts']>
    > = [];

    for (const categoryIds of categoryBuckets) {
      const remaining = take - products.length;
      if (remaining <= 0) break;

      products.push(
        ...(await this.productRepository.findRelatedProducts({
          categoryIds,
          excludeProductIds: [
            source.id,
            ...products.map((product) => product.id),
          ],
          take: remaining,
        })),
      );
    }

    if (products.length < take) {
      products.push(
        ...(await this.productRepository.findRelatedProducts({
          excludeProductIds: [
            source.id,
            ...products.map((product) => product.id),
          ],
          take: take - products.length,
        })),
      );
    }

    const serializedProducts = products.map((product) =>
      serializeProduct(product, currentUser),
    );
    return this.assetsService
      ? this.assetsService.attachImagePlaceholders(serializedProducts)
      : serializedProducts;
  }
}
