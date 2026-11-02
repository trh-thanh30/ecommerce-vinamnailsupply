import { Injectable } from '@nestjs/common';
import { Product } from '@prisma/client';
import { ConflictError, NotFoundError } from 'app/common/response';
import { normalizeOptionalWholesalePrice } from 'app/common/utils/price.util';
import { toSlug } from 'common/utils/string.util';
import { AssetsService } from '../../assets/assets.service';
import { InventoryService } from '../../inventory/inventory.service';
import { TagService } from '../../tag/tag.service';
import { TaxCategoryService } from '../../tax-category/tax-category.service';
import { UpdateProductDto } from '../dto/update-product.dto';
import { ProductRepository } from '../repositories/product.repository';
import {
  ProductRequestUser,
  canAccessInactiveProducts,
  serializeProduct,
  validatePhysicalShippingFields,
  validateProductImageCount,
  validateProductPrices,
} from './product-business-rules';

@Injectable()
export class UpdateProductUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly assetsService: AssetsService,
    private readonly tagService: TagService,
    private readonly inventoryService: InventoryService,
    private readonly taxCategoryService: TaxCategoryService,
  ) {}

  async execute(
    id: string,
    dto: UpdateProductDto,
    user: ProductRequestUser,
    files?: { images?: Express.Multer.File[] },
  ): Promise<Product> {
    const product = await this.productRepository.findOneForAccess(
      id,
      canAccessInactiveProducts(user),
    );

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const hasVariants = product.variants.length > 0;
    const effectiveDto: UpdateProductDto = { ...dto };
    if (hasVariants) {
      delete effectiveDto.base_price;
      delete effectiveDto.sale_price;
      delete effectiveDto.wholesale_price;
      delete effectiveDto.cost_price;
    }

    const updatesWholesalePrice = effectiveDto.wholesale_price !== undefined;
    const normalizedWholesalePrice = updatesWholesalePrice
      ? normalizeOptionalWholesalePrice(effectiveDto.wholesale_price)
      : undefined;
    const existingWholesalePrice: number | undefined =
      normalizeOptionalWholesalePrice(product.wholesale_price) ?? undefined;

    validateProductPrices(
      effectiveDto.base_price ?? Number(product.base_price),
      effectiveDto.sale_price ??
        (product.sale_price ? Number(product.sale_price) : undefined),
      updatesWholesalePrice
        ? (normalizedWholesalePrice ?? undefined)
        : existingWholesalePrice,
      effectiveDto.cost_price ??
        (product.cost_price ? Number(product.cost_price) : undefined),
    );
    validatePhysicalShippingFields({
      is_physical: effectiveDto.is_physical ?? product.is_physical,
      weight:
        effectiveDto.weight ??
        (product.weight ? Number(product.weight) : undefined),
      length:
        effectiveDto.length ??
        (product.length ? Number(product.length) : undefined),
      width:
        effectiveDto.width ??
        (product.width ? Number(product.width) : undefined),
      height:
        effectiveDto.height ??
        (product.height ? Number(product.height) : undefined),
      parcel_type: effectiveDto.parcel_type ?? product.parcel_type ?? undefined,
      is_liquid: effectiveDto.is_liquid ?? product.is_liquid,
      is_big_size: effectiveDto.is_big_size ?? product.is_big_size,
      is_flammable: effectiveDto.is_flammable ?? product.is_flammable,
    });

    const name = effectiveDto.name?.trim() || undefined;
    const sku = effectiveDto.sku?.trim() || null;
    const barcode = effectiveDto.barcode?.trim() || null;
    let slug = effectiveDto.slug?.trim() || undefined;

    if (name && name !== product.name && !effectiveDto.slug) {
      slug = toSlug(name);
    }

    await this.assertNoProductConflict('name', name, product.name, id);
    await this.assertNoProductConflict('slug', slug, product.slug, id);
    await this.assertNoProductConflict('sku', sku, product.sku, id);
    await this.assertNoProductConflict('barcode', barcode, product.barcode, id);

    let category_name = product.category_name;
    if (
      effectiveDto.category_id &&
      effectiveDto.category_id !== product.category_id
    ) {
      const category = await this.productRepository.findCategoryById(
        effectiveDto.category_id,
      );
      if (!category || category.is_deleted) {
        throw new NotFoundError('Category not found');
      }
      category_name = category.name;
    }

    const shouldUpdateBrand = Object.hasOwn(effectiveDto, 'brand_id');
    let brand_name = shouldUpdateBrand ? null : product.brand_name;
    if (effectiveDto.brand_id && effectiveDto.brand_id !== product.brand_id) {
      const brand = await this.productRepository.findBrandById(
        effectiveDto.brand_id,
      );
      if (!brand) throw new NotFoundError('Brand not found');
      brand_name = brand.name;
    }

    if (effectiveDto.tax_category_id) {
      await this.taxCategoryService.assertActive(effectiveDto.tax_category_id);
    }

    const finalImagesKeys = Array.isArray(effectiveDto.images)
      ? [...effectiveDto.images].filter((i) => typeof i === 'string')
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

    const resolvedTags = effectiveDto.tags
      ? (await this.tagService.findOrCreateTags(effectiveDto.tags)).map(
          (t) => ({
            id: t.id,
          }),
        )
      : undefined;

    return this.productRepository.transaction(async (tx) => {
      await this.productRepository.update(
        id,
        {
          name,
          base_price: effectiveDto.base_price,
          sale_price: effectiveDto.sale_price,
          wholesale_price: updatesWholesalePrice
            ? normalizedWholesalePrice
            : undefined,
          cost_price: effectiveDto.cost_price,
          description: effectiveDto.description,
          short_desc: effectiveDto.short_desc,
          weight: effectiveDto.weight,
          is_physical: effectiveDto.is_physical,
          length: effectiveDto.length,
          width: effectiveDto.width,
          height: effectiveDto.height,
          parcel_type: effectiveDto.parcel_type,
          is_liquid: effectiveDto.is_liquid,
          is_big_size: effectiveDto.is_big_size,
          is_flammable: effectiveDto.is_flammable,
          no_free_shipping: effectiveDto.no_free_shipping,
          status: effectiveDto.status,
          is_featured: effectiveDto.is_featured,
          ...((effectiveDto.images || files?.images?.length) && {
            images: finalImagesKeys,
          }),
          slug,
          sku,
          barcode,
          ...(effectiveDto.category_id && {
            category: { connect: { id: effectiveDto.category_id } },
            category_name,
          }),
          ...(effectiveDto.tax_category_id && {
            tax_category: { connect: { id: effectiveDto.tax_category_id } },
          }),
          ...(shouldUpdateBrand && {
            brand: effectiveDto.brand_id
              ? { connect: { id: effectiveDto.brand_id } }
              : { disconnect: true },
            brand_name,
          }),
          ...(resolvedTags && {
            tags: { set: [], connect: resolvedTags },
          }),
          ...(effectiveDto.quantity !== undefined && {
            quantity: effectiveDto.quantity,
          }),
        },
        tx,
      );

      if (
        effectiveDto.is_tracking !== undefined ||
        effectiveDto.quantity !== undefined ||
        effectiveDto.min_quantity !== undefined
      ) {
        await this.inventoryService.updateSettingsByProductId(
          id,
          {
            is_tracking: effectiveDto.is_tracking,
            quantity: effectiveDto.quantity,
            min_quantity: effectiveDto.min_quantity,
          },
          tx,
        );
      }

      const freshProduct = await this.productRepository.findFullById(id, tx);

      return serializeProduct(freshProduct!, user);
    });
  }

  private async assertNoProductConflict(
    field: 'name' | 'slug' | 'sku' | 'barcode',
    value: string | null | undefined,
    currentValue: string | null,
    productId: string,
  ) {
    if (!value || value === currentValue) return;

    const existing = await this.productRepository.findConflictByField(
      field,
      value,
      productId,
    );
    if (existing) {
      throw new ConflictError(
        `Product with ${field} "${value}" already exists`,
      );
    }
  }
}
