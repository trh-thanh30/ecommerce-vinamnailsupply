import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductVariant } from '@prisma/client';
import { normalizeOptionalWholesalePrice } from 'app/common/utils/price.util';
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

    const updatesWholesalePrice = dto.wholesale_price !== undefined;
    const normalizedWholesalePrice = updatesWholesalePrice
      ? normalizeOptionalWholesalePrice(dto.wholesale_price)
      : undefined;
    const existingWholesalePrice: number | undefined =
      normalizeOptionalWholesalePrice(variant.wholesale_price) ?? undefined;

    validateVariantPrices(
      dto.price ?? Number(variant.price),
      updatesWholesalePrice
        ? (normalizedWholesalePrice ?? undefined)
        : existingWholesalePrice,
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

    const { quantity, min_quantity, is_tracking, options } = dto;
    const attributesUpdate =
      options !== undefined ? mapVariantOptions(options) : undefined;
    const updateData: Prisma.ProductVariantUpdateInput = {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.sku !== undefined && { sku: dto.sku }),
      ...(dto.barcode !== undefined && { barcode: dto.barcode }),
      ...(dto.price !== undefined && { price: dto.price }),
      ...(dto.cost_price !== undefined && { cost_price: dto.cost_price }),
      ...(dto.weight !== undefined && { weight: dto.weight }),
      ...(dto.length !== undefined && { length: dto.length }),
      ...(dto.width !== undefined && { width: dto.width }),
      ...(dto.height !== undefined && { height: dto.height }),
      ...(dto.image_url !== undefined && { image_url: dto.image_url }),
      ...(dto.is_active !== undefined && { is_active: dto.is_active }),
      ...(updatesWholesalePrice && {
        wholesale_price: normalizedWholesalePrice,
      }),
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
    };

    return this.productVariantRepository.update(id, updateData);
  }
}
