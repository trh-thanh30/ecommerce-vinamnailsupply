import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { ProductRepository } from '../repository/product.repository';
import {
  ProductPricingUser,
  canAccessInactiveProducts,
  serializeProduct,
} from './product-business-rules';

@Injectable()
export class GetProductUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async findById(id: string, currentUser?: ProductPricingUser | null) {
    const product = await this.productRepository.findOneForAccess(
      id,
      canAccessInactiveProducts(currentUser),
    );

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    return serializeProduct(product, currentUser?.customer_tier);
  }

  async findBySlug(slug: string, currentUser?: ProductPricingUser | null) {
    const product = await this.productRepository.findBySlugForAccess(
      slug,
      canAccessInactiveProducts(currentUser),
    );

    if (!product) {
      throw new NotFoundError(`Product with slug "${slug}" not found`);
    }

    return serializeProduct(product, currentUser?.customer_tier);
  }
}
