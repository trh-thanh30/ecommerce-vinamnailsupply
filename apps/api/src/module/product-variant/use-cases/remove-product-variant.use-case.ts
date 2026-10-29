import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductVariantRepository } from '../repositories/product-variant.repository';

@Injectable()
export class RemoveProductVariantUseCase {
  constructor(
    private readonly productVariantRepository: ProductVariantRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const variant = await this.productVariantRepository.findOne(id);
    if (!variant || variant.is_deleted) {
      throw new NotFoundException('Product variant not found');
    }

    const orderItemCount =
      await this.productVariantRepository.countOrderItems(id);
    if (orderItemCount > 0) {
      throw new BadRequestException(
        'Cannot delete variant that exists in orders',
      );
    }

    const timestamp = Date.now();
    await this.productVariantRepository.update(id, {
      is_deleted: true,
      deleted_at: new Date(),
      sku: `${variant.sku}_del_${timestamp}`,
      name: `${variant.name} (DELETED)`,
    });
  }
}
