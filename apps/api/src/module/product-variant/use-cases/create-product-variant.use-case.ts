import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductVariant } from '@prisma/client';
import { normalizeOptionalWholesalePrice } from 'app/common/utils/price.util';
import { GenerateProductSkuUseCase } from 'app/module/product/use-cases/generate-sku.use-case';
import { InventoryService } from '../../inventory/inventory.service';
import { CreateProductVariantDto } from '../dto/create-product-variant.dto';
import { ProductVariantRepository } from '../repositories/product-variant.repository';
import {
  mapVariantOptions,
  validateVariantPrices,
} from './product-variant-business-rules';

@Injectable()
export class CreateProductVariantUseCase {
  constructor(
    private readonly productVariantRepository: ProductVariantRepository,
    private readonly generateSkuUseCase: GenerateProductSkuUseCase,
    private readonly inventoryService: InventoryService,
  ) {}

  async execute(
    dto: CreateProductVariantDto,
    tx?: Prisma.TransactionClient,
  ): Promise<ProductVariant> {
    const {
      product_id,
      quantity = 0,
      min_quantity = 0,
      is_tracking = false,
      options,
      ...variantData
    } = dto;
    const wholesalePrice = normalizeOptionalWholesalePrice(dto.wholesale_price);

    const client = tx;
    const product = await this.productVariantRepository.findProductById(
      product_id,
      client,
    );
    if (!product || product.is_deleted) {
      throw new NotFoundException('Product not found');
    }

    const existingVariantInProduct =
      await this.productVariantRepository.findNameInProduct(
        product_id,
        dto.name,
        undefined,
        client,
      );
    if (existingVariantInProduct) {
      throw new ConflictException(
        `Variant name ${dto.name} already exists in product`,
      );
    }

    validateVariantPrices(
      dto.price,
      wholesalePrice ?? undefined,
      dto.cost_price,
    );

    let sku = variantData.sku?.trim() || null;
    if (sku) {
      const existingVariantSku =
        await this.productVariantRepository.findVariantSku(
          sku,
          undefined,
          client,
        );
      const existingProductSku =
        await this.productVariantRepository.findProductSku(sku, client);

      if (existingVariantSku || existingProductSku) {
        throw new ConflictException(`SKU "${sku}" already exists in system`);
      }
    } else {
      sku = tx
        ? await this.generateSkuUseCase.generateSkuWithTransaction(tx)
        : await this.generateSkuUseCase.generateSku();
    }

    const attributes = mapVariantOptions(options);
    const execute = async (client: Prisma.TransactionClient) => {
      const variant = await this.productVariantRepository.create(
        {
          ...variantData,
          wholesale_price: wholesalePrice,
          product_id,
          sku,
          attributes,
          barcode: variantData.barcode?.trim() || null,
          quantity,
        },
        client,
      );

      await this.inventoryService.create(
        {
          variant_id: variant.id,
          product_name: product.name,
          variant_name: variant.name,
          quantity,
          min_quantity,
          is_tracking,
        },
        client,
      );

      return variant;
    };

    return tx
      ? execute(tx)
      : this.productVariantRepository.transaction(execute);
  }
}
