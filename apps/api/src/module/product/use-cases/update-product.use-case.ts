import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Product, User } from '@prisma/client';
import { toSlug } from 'common/helpers/string.util';
import { AssetsService } from '../../assets/assets.service';
import { InventoryService } from '../../inventory/inventory.service';
import { TagService } from '../../tag/tag.service';
import { UpdateProductDto } from '../dto/update-product.dto';
import { ProductRepository } from '../repository/product.repository';
import {
  canAccessInactiveProducts,
  serializeProduct,
  validatePhysicalShippingFields,
  validateProductPrices,
} from './product-business-rules';

@Injectable()
export class UpdateProductUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly assetsService: AssetsService,
    private readonly tagService: TagService,
    private readonly inventoryService: InventoryService,
  ) {}

  async execute(
    id: string,
    dto: UpdateProductDto,
    user: User,
    files?: { images?: Express.Multer.File[] },
  ): Promise<Product> {
    const product = await this.productRepository.findOneForAccess(
      id,
      canAccessInactiveProducts(user),
    );

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    validateProductPrices(
      dto.base_price ?? Number(product.base_price),
      dto.sale_price ??
        (product.sale_price ? Number(product.sale_price) : undefined),
      dto.wholesale_price ??
        (product.wholesale_price ? Number(product.wholesale_price) : undefined),
      dto.cost_price ??
        (product.cost_price ? Number(product.cost_price) : undefined),
    );
    validatePhysicalShippingFields({
      is_physical: dto.is_physical ?? product.is_physical,
      weight:
        dto.weight ?? (product.weight ? Number(product.weight) : undefined),
      length:
        dto.length ?? (product.length ? Number(product.length) : undefined),
      width: dto.width ?? (product.width ? Number(product.width) : undefined),
      height:
        dto.height ?? (product.height ? Number(product.height) : undefined),
      parcel_type: dto.parcel_type ?? product.parcel_type ?? undefined,
    });

    const name = dto.name?.trim() || undefined;
    const sku = dto.sku?.trim() || null;
    const barcode = dto.barcode?.trim() || null;
    let slug = dto.slug?.trim() || undefined;

    if (name && name !== product.name && !dto.slug) {
      slug = toSlug(name);
    }

    await this.assertNoProductConflict('name', name, product.name, id);
    await this.assertNoProductConflict('slug', slug, product.slug, id);
    await this.assertNoProductConflict('sku', sku, product.sku, id);
    await this.assertNoProductConflict('barcode', barcode, product.barcode, id);

    let category_name = product.category_name;
    if (dto.category_id && dto.category_id !== product.category_id) {
      const category = await this.productRepository.findCategoryById(
        dto.category_id,
      );
      if (!category || category.is_deleted) {
        throw new NotFoundException('Category not found');
      }
      category_name = category.name;
    }

    let brand_name = product.brand_name;
    if (dto.brand_id && dto.brand_id !== product.brand_id) {
      const brand = await this.productRepository.findBrandById(dto.brand_id);
      if (!brand) throw new NotFoundException('Brand not found');
      brand_name = brand.name;
    }

    const finalImagesKeys = Array.isArray(dto.images)
      ? [...dto.images].filter((i) => typeof i === 'string')
      : [];

    if (files?.images?.length) {
      for (const file of files.images) {
        const uploadRes = await this.assetsService.uploadFile(user, file, {
          folder: 'products',
        });
        finalImagesKeys.push(uploadRes.url);
      }
    }

    const resolvedTags = dto.tags
      ? (await this.tagService.findOrCreateTags(dto.tags)).map((t) => ({
          id: t.id,
        }))
      : undefined;

    return this.productRepository.transaction(async (tx) => {
      await this.productRepository.update(
        id,
        {
          name,
          base_price: dto.base_price,
          sale_price: dto.sale_price,
          wholesale_price: dto.wholesale_price,
          cost_price: dto.cost_price,
          description: dto.description,
          short_desc: dto.short_desc,
          weight: dto.weight,
          is_physical: dto.is_physical,
          length: dto.length,
          width: dto.width,
          height: dto.height,
          parcel_type: dto.parcel_type,
          is_liquid: dto.is_liquid,
          is_flammable: dto.is_flammable,
          status: dto.status,
          is_featured: dto.is_featured,
          ...((dto.images || files?.images?.length) && {
            images: finalImagesKeys,
          }),
          slug,
          sku,
          barcode,
          ...(dto.category_id && {
            category: { connect: { id: dto.category_id } },
            category_name,
          }),
          ...(dto.brand_id && {
            brand: { connect: { id: dto.brand_id } },
            brand_name,
          }),
          ...(resolvedTags && {
            tags: { set: [], connect: resolvedTags },
          }),
          ...(dto.quantity !== undefined && { quantity: dto.quantity }),
        },
        tx,
      );

      if (
        dto.is_tracking !== undefined ||
        dto.quantity !== undefined ||
        dto.min_quantity !== undefined
      ) {
        await this.inventoryService.updateSettingsByProductId(
          id,
          {
            is_tracking: dto.is_tracking,
            quantity: dto.quantity,
            min_quantity: dto.min_quantity,
          },
          tx,
        );
      }

      const freshProduct = await this.productRepository.findFullById(id, tx);
      return serializeProduct(freshProduct!, user.customer_tier);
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
      throw new ConflictException(
        `Product with ${field} "${value}" already exists`,
      );
    }
  }
}
