import { Injectable } from '@nestjs/common';
import { Product, ProductVariant } from '@prisma/client';
import { ConflictError, NotFoundError } from 'app/common/response';
import { normalizeOptionalWholesalePrice } from 'app/common/utils/price.util';
import { toSlug } from 'common/utils/string.util';
import { AssetsService } from '../../assets/assets.service';
import { InventoryService } from '../../inventory/inventory.service';
import { ProductVariantService } from '../../product-variant/product-variant.service';
import { TagService } from '../../tag/tag.service';
import { TaxCategoryService } from '../../tax-category/tax-category.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { ProductRepository } from '../repositories/product.repository';
import { GenerateProductSkuUseCase } from './generate-sku.use-case';
import {
  ProductRequestUser,
  serializeProduct,
  validatePhysicalShippingFields,
  validateProductImageCount,
  validateProductPrices,
} from './product-business-rules';

@Injectable()
export class CreateProductUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly assetsService: AssetsService,
    private readonly generateSkuUseCase: GenerateProductSkuUseCase,
    private readonly tagService: TagService,
    private readonly variantService: ProductVariantService,
    private readonly inventoryService: InventoryService,
    private readonly taxCategoryService: TaxCategoryService,
  ) {}

  async execute(
    dto: CreateProductDto,
    user: ProductRequestUser,
    files?: { images?: Express.Multer.File[] },
  ): Promise<Product & { variants: ProductVariant[] }> {
    const { variants: variantDtos = [] } = dto;
    const wholesalePrice = normalizeOptionalWholesalePrice(dto.wholesale_price);

    const nameExists = await this.productRepository.findExistingByName(
      dto.name,
    );
    if (nameExists) {
      throw new ConflictError(`Product with name "${dto.name}" already exists`);
    }

    validateProductPrices(
      dto.base_price,
      dto.sale_price,
      wholesalePrice ?? undefined,
      dto.cost_price,
    );
    validatePhysicalShippingFields(dto);

    const category = await this.productRepository.findCategoryById(
      dto.category_id,
    );
    if (!category || category.is_deleted) {
      throw new NotFoundError('Category not found');
    }

    const taxCategory = await this.taxCategoryService.assertActive(
      dto.tax_category_id,
    );

    let brand_name: string | null = null;
    if (dto.brand_id) {
      const brand = await this.productRepository.findBrandById(dto.brand_id);
      if (!brand) throw new NotFoundError('Brand not found');
      brand_name = brand.name;
    }

    let connectedTags: { id: string }[] = [];
    if (dto.tags && dto.tags.length > 0) {
      const tags = await this.tagService.findOrCreateTags(dto.tags);
      connectedTags = tags.map((t) => ({ id: t.id }));
    }

    const slug = toSlug(dto.name);
    const finalImagesKeys = Array.isArray(dto.images)
      ? [...dto.images].filter((i) => typeof i === 'string')
      : [];

    validateProductImageCount(finalImagesKeys, files?.images?.length ?? 0);

    if (files?.images?.length) {
      for (const file of files.images) {
        const uploadRes = await this.assetsService.uploadFile(user, file, {
          folder: 'products',
        });
        finalImagesKeys.push(uploadRes.url);
      }
    }

    return this.productRepository.transaction(async (tx) => {
      let productSku = dto.sku?.trim() || null;
      if (!productSku) {
        productSku =
          await this.generateSkuUseCase.generateSkuWithTransaction(tx);
      }

      const product = await this.productRepository.create(
        {
          name: dto.name,
          base_price: dto.base_price,
          sale_price: dto.sale_price,
          wholesale_price: wholesalePrice,
          cost_price: dto.cost_price,
          description: dto.description,
          short_desc: dto.short_desc,
          weight: dto.weight,
          is_physical: dto.is_physical ?? true,
          length: dto.length,
          width: dto.width,
          height: dto.height,
          parcel_type: dto.parcel_type,
          is_liquid: dto.is_liquid ?? false,
          is_big_size: dto.is_big_size ?? false,
          is_flammable: dto.is_flammable ?? false,
          no_free_shipping: dto.no_free_shipping ?? false,
          status: dto.status,
          is_featured: dto.is_featured,
          brand: dto.brand_id ? { connect: { id: dto.brand_id } } : undefined,
          category: { connect: { id: dto.category_id } },
          tax_category: { connect: { id: taxCategory.id } },
          brand_name,
          category_name: category.name,
          tags: { connect: connectedTags },
          images: finalImagesKeys,
          slug,
          sku: productSku,
          barcode: dto.barcode?.trim() || null,
          quantity: dto.quantity ?? 0,
        },
        tx,
      );

      await this.inventoryService.create(
        {
          product_id: product.id,
          product_name: product.name,
          quantity: dto.quantity ?? 0,
          min_quantity: dto.min_quantity ?? 0,
          is_tracking: dto.is_tracking ?? false,
        },
        tx,
      );

      for (const vDto of variantDtos) {
        await this.variantService.create(
          {
            ...vDto,
            product_id: product.id,
          },
          tx,
        );
      }

      const fullProduct = await this.productRepository.findFullById(
        product.id,
        tx,
      );

      return serializeProduct(fullProduct!, user);
    });
  }
}
