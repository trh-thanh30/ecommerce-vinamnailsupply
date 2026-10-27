import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductVariant } from '@prisma/client';
import { UpdateProductVariantDto } from '../dto/update-product-variant.dto';
import { ProductVariantRepository } from '../repositories/product-variant.repository';
import {
  mapVariantOptions,
  validateVariantPrices,
} from './product-variant-business-rules';

@Injectable()
export class UpdateProductVariantUseCase {
  constructor(
    private readonly productVariantRepository: ProductVariantRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateProductVariantDto,
  ): Promise<ProductVariant> {
    const variant = await this.productVariantRepository.findOne(id);
    if (!variant || variant.is_deleted) {
      throw new NotFoundException('Product variant not found');
    }

    validateVariantPrices(
      dto.price ?? Number(variant.price),
      dto.wholesale_price ??
        (variant.wholesale_price ? Number(variant.wholesale_price) : undefined),
      dto.cost_price ??
        (variant.cost_price ? Number(variant.cost_price) : undefined),
    );

    const existingVariantInProduct =
      await this.productVariantRepository.findNameInProduct(
        variant.product_id,
        dto.name,
        id,
      );

    if (existingVariantInProduct) {
      throw new ConflictException(
        `Variant name ${dto.name} already exists in product`,
      );
    }

    if (dto.sku && dto.sku !== variant.sku) {
      const existing = await this.productVariantRepository.findVariantSku(
        dto.sku,
        id,
      );
      if (existing) throw new ConflictException(`SKU "${dto.sku}" is taken`);
    }

    const { quantity, min_quantity, is_tracking, options, ...updateData } = dto;
    const attributesUpdate =
      options !== undefined ? mapVariantOptions(options) : undefined;

    return this.productVariantRepository.update(id, {
      ...updateData,
      ...(attributesUpdate !== undefined && { attributes: attributesUpdate }),
      ...((quantity !== undefined ||
        min_quantity !== undefined ||
        is_tracking !== undefined) && {
        inventory: {
          update: {
            ...(quantity !== undefined && { quantity }),
            ...(min_quantity !== undefined && { min_quantity }),
            ...(is_tracking !== undefined && { is_tracking }),
          },
        },
      }),
      ...(quantity !== undefined && { quantity }),
    });
  }
}
