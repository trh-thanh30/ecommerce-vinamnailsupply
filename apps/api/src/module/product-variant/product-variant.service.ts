import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProductVariant } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';

import { GenerateProductSkuUseCase } from '../product/use-cases/generate-sku.use-case';

@Injectable()
export class ProductVariantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generateSkuUseCase: GenerateProductSkuUseCase,
    private readonly inventoryService: InventoryService,
  ) {}

  /**
   * Create a new product variant
   */
  async create(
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

    const client = tx || this.prisma;

    // 1. Check if product exists
    const product = await client.product.findUnique({
      where: { id: product_id },
      include: { inventory: true },
    });

    if (!product || product.is_deleted) {
      throw new NotFoundException('Product not found');
    }

    const existingVariantInProduct = await client.productVariant.findFirst({
      where: {
        product_id,
        name: dto.name,
        is_deleted: false,
      },
    });

    if (existingVariantInProduct) {
      throw new ConflictException(
        `Variant name ${dto.name} already exists in product`,
      );
    }

    this.validateVariantPrices(dto.price, dto.wholesale_price, dto.cost_price);

    // 2. Handle SKU uniqueness
    let sku = variantData.sku?.trim() || null;
    if (sku) {
      // Check SKU uniqueness vs variants
      const existingVariantSku = await client.productVariant.findFirst({
        where: { sku, is_deleted: false },
      });
      // Check SKU uniqueness vs products
      const existingProductSku = await client.product.findFirst({
        where: { sku, is_deleted: false },
      });

      if (existingVariantSku || existingProductSku) {
        throw new ConflictException(`SKU "${sku}" already exists in system`);
      }
    } else {
      sku = tx
        ? await this.generateSkuUseCase.generateSkuWithTransaction(tx)
        : await this.generateSkuUseCase.generateSku();
    }

    const attributes: Record<string, string> = {};
    if (options && options.length > 0) {
      for (const opt of options) {
        if (opt.name && opt.value) {
          attributes[opt.name] = opt.value;
        }
      }
    }

    const execute = async (client: Prisma.TransactionClient) => {
      // a. Create Variant
      const variant = await client.productVariant.create({
        data: {
          ...variantData,
          product_id,
          sku,
          attributes,
          barcode: variantData.barcode?.trim() || null,
          quantity,
        },
      });

      // b. Create Inventory via InventoryService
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

    return tx ? execute(tx) : this.prisma.$transaction(execute);
  }

  /**
   * Get all variants for a product with pagination and filters
   */
  async findAllByProduct(
    productId: string,
    prismaQuery: {
      where: Prisma.ProductVariantWhereInput;
      skip: number;
      take: number;
      orderBy: Prisma.ProductVariantOrderByWithRelationInput[];
    },
  ) {
    const { where, skip, take, orderBy } = prismaQuery;

    const finalWhere: Prisma.ProductVariantWhereInput = {
      ...where,
      product_id: productId,
      is_deleted: false,
    };

    const [items, total] = await Promise.all([
      this.prisma.productVariant.findMany({
        where: finalWhere,
        skip,
        take,
        orderBy,
        include: { inventory: true },
      }),
      this.prisma.productVariant.count({ where: finalWhere }),
    ]);

    return {
      items,
      total,
    };
  }

  /**
   * Find a variant by ID
   */
  async findOne(id: string): Promise<ProductVariant> {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id },
      include: {
        product: true,
        inventory: true,
      },
    });

    if (!variant || variant.is_deleted) {
      throw new NotFoundException('Product variant not found');
    }

    return variant;
  }

  /**
   * Update a variant
   */
  async update(
    id: string,
    dto: UpdateProductVariantDto,
  ): Promise<ProductVariant> {
    const variant = await this.findOne(id);

    this.validateVariantPrices(
      dto.price ?? Number(variant.price),
      dto.wholesale_price ??
        (variant.wholesale_price ? Number(variant.wholesale_price) : undefined),
      dto.cost_price ??
        (variant.cost_price ? Number(variant.cost_price) : undefined),
    );

    // Business Logic: SKU/Barcode uniqueness check
    const existingVariantInProduct = await this.prisma.productVariant.findFirst(
      {
        where: {
          product_id: variant.product_id,
          name: dto.name,
          is_deleted: false,
          id: { not: id },
        },
      },
    );

    if (existingVariantInProduct) {
      throw new ConflictException(
        `Variant name ${dto.name} already exists in product`,
      );
    }

    if (dto.sku && dto.sku !== variant.sku) {
      const existing = await this.prisma.productVariant.findFirst({
        where: { sku: dto.sku, is_deleted: false, id: { not: id } },
      });
      if (existing) throw new ConflictException(`SKU "${dto.sku}" is taken`);
    }

    const { quantity, min_quantity, is_tracking, options, ...updateData } = dto;

    // Map options to attributes if provided
    const attributesUpdate: Record<string, string> | undefined =
      options !== undefined
        ? options.reduce<Record<string, string>>((acc, opt) => {
            if (opt.name && opt.value) {
              acc[opt.name] = opt.value;
            }
            return acc;
          }, {})
        : undefined;

    return this.prisma.productVariant.update({
      where: { id },
      data: {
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
      },
      include: { inventory: true },
    });
  }

  /**
   * Delete a variant (soft delete)
   * Requirement: Cannot delete if exists in OrderItem
   */
  async remove(id: string): Promise<void> {
    const variant = await this.findOne(id);

    // Check if used in any OrderItem
    const orderItemCount = await this.prisma.orderItem.count({
      where: { variant_id: id },
    });

    if (orderItemCount > 0) {
      throw new BadRequestException(
        'Cannot delete variant that exists in orders',
      );
    }

    const timestamp = Date.now();
    await this.prisma.productVariant.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        // Append tag to avoid uniqueness conflicts later
        sku: `${variant.sku}_del_${timestamp}`,
        name: `${variant.name} (DELETED)`,
      },
    });
  }

  private validateVariantPrices(
    price: number,
    wholesalePrice?: number,
    costPrice?: number,
  ) {
    if (price < 0) {
      throw new BadRequestException('Variant price must be at least 0');
    }

    if (
      wholesalePrice !== undefined &&
      wholesalePrice !== null &&
      wholesalePrice >= price
    ) {
      throw new BadRequestException(
        'Variant wholesale price must be lower than variant price',
      );
    }

    if (costPrice !== undefined && costPrice !== null && costPrice > price) {
      throw new BadRequestException(
        'Variant cost price cannot be higher than variant price',
      );
    }
  }
}
