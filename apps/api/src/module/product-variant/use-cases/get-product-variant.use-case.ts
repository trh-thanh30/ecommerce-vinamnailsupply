import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductVariantRepository } from '../repositories/product-variant.repository';

@Injectable()
export class GetProductVariantUseCase {
  constructor(
    private readonly productVariantRepository: ProductVariantRepository,
  ) {}

  async execute(id: string) {
    const variant = await this.productVariantRepository.findOne(id);
    if (!variant || variant.is_deleted) {
      throw new NotFoundException('Product variant not found');
    }

    return variant;
  }
}
