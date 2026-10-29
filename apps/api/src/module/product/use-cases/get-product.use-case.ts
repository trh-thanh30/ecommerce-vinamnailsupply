import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { ProductRepository } from '../repositories/product.repository';
import {
  ProductPricingUser,
  canAccessInactiveProducts,
  serializeProduct,
} from './product-business-rules';

@Injectable()
export class GetProductUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async findById(
    id: string,
    currentUser?: ProductPricingUser | null,
    includeDiscount = false,
  ) {
    const product = await this.productRepository.findOneForAccess(
      id,
      canAccessInactiveProducts(currentUser),
    );

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const serializedProduct = serializeProduct(
      product,
      currentUser?.customer_tier,
    );

    if (!includeDiscount) {
      return serializedProduct;
    }

    return {
      ...serializedProduct,
      discount: await this.getQuantityDiscount(product.id),
    };
  }

  async findBySlug(
    slug: string,
    currentUser?: ProductPricingUser | null,
    includeDiscount = false,
  ) {
    const product = await this.productRepository.findBySlugForAccess(
      slug,
      canAccessInactiveProducts(currentUser),
    );

    if (!product) {
      throw new NotFoundError(`Product with slug "${slug}" not found`);
    }

    const serializedProduct = serializeProduct(
      product,
      currentUser?.customer_tier,
    );

    if (!includeDiscount) {
      return serializedProduct;
    }

    return {
      ...serializedProduct,
      discount: await this.getQuantityDiscount(product.id),
    };
  }

  private async getQuantityDiscount(productId: string) {
    const coupon =
      await this.productRepository.findActiveQuantityDiscountForProduct(
        productId,
      );

    if (!coupon) {
      return null;
    }

    return {
      coupon_id: coupon.id,
      code: coupon.code,
      name: coupon.name,
      tiers: coupon.quantity_tiers.map((tier) => ({
        min_quantity: tier.min_quantity,
        discount_value: Number(tier.discount_value),
        max_discount: tier.max_discount ? Number(tier.max_discount) : null,
      })),
    };
  }
}
