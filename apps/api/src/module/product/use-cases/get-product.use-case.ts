import { Injectable, NotFoundException } from '@nestjs/common';
import { User } from '@prisma/client';
import { ProductRepository } from '../repository/product.repository';
import {
  canAccessInactiveProducts,
  serializeProduct,
} from './product-business-rules';

@Injectable()
export class GetProductUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async findById(
    id: string,
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ) {
    const product = await this.productRepository.findOneForAccess(
      id,
      canAccessInactiveProducts(currentUser),
    );

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return serializeProduct(product, currentUser?.customer_tier);
  }

  async findBySlug(
    slug: string,
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ) {
    const product = await this.productRepository.findBySlugForAccess(
      slug,
      canAccessInactiveProducts(currentUser),
    );

    if (!product) {
      throw new NotFoundException(`Product with slug "${slug}" not found`);
    }

    return serializeProduct(product, currentUser?.customer_tier);
  }
}
