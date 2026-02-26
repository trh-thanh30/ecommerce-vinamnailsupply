import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductVariant } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';

import { GenerateProductSkuUseCase } from '../product/use-cases/generate-sku.use-case';

@Injectable()
export class ProductVariantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generateSkuUseCase: GenerateProductSkuUseCase,
  ) {}

  /**
   * Create a new product variant
   */
  async create(dto: CreateProductVariantDto): Promise<ProductVariant> {
    // Check if product exists
    const product = await this.prisma.product.findUnique({
      where: { id: dto.product_id },
    });
    if (!product || product.is_deleted) {
      throw new NotFoundException('Product not found');
    }

    // Check SKU uniqueness
    let sku = dto.sku?.trim() || null;
    if (sku) {
      const existingSku = await this.prisma.productVariant.findFirst({
        where: { sku, is_deleted: false },
      });
      if (existingSku) {
        throw new ConflictException(`Variant with SKU "${sku}" already exists`);
      }
    } else {
      sku = await this.generateSkuUseCase.generateSku();
    }

    // Check barcode uniqueness if provided
    if (dto.barcode) {
      const existingBarcode = await this.prisma.productVariant.findFirst({
        where: { barcode: dto.barcode, is_deleted: false },
      });
      if (existingBarcode) {
        throw new ConflictException(
          `Variant with barcode "${dto.barcode}" already exists`,
        );
      }
    }

    return this.prisma.productVariant.create({
      data: {
        ...dto,
        sku,
        barcode: dto.barcode?.trim() || null,
        inventory: {
          create: {
            quantity: 0,
            reserved: 0,
          },
        },
      },
    });
  }

  /**
   * Get all variants for a product
   */
  async findAll(productId: string): Promise<ProductVariant[]> {
    return this.prisma.productVariant.findMany({
      where: { product_id: productId, is_deleted: false },
      orderBy: { created_at: 'asc' },
    });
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

    // Validate prices if updated
    if (dto.price !== undefined && dto.price < 0) {
      throw new BadRequestException('Price must be at least 0');
    }
    if (dto.cost_price !== undefined && dto.cost_price < 0) {
      throw new BadRequestException('Cost price must be at least 0');
    }

    if (dto.sku && dto.sku !== variant.sku) {
      const existingSku = await this.prisma.productVariant.findFirst({
        where: { sku: dto.sku, is_deleted: false, id: { not: id } },
      });
      if (existingSku) {
        throw new ConflictException(
          `Variant with SKU "${dto.sku}" already exists`,
        );
      }
    }

    if (dto.barcode && dto.barcode !== variant.barcode) {
      const existingBarcode = await this.prisma.productVariant.findFirst({
        where: { barcode: dto.barcode, is_deleted: false, id: { not: id } },
      });
      if (existingBarcode) {
        throw new ConflictException(
          `Variant with barcode "${dto.barcode}" already exists`,
        );
      }
    }

    return this.prisma.productVariant.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * Delete a variant (soft delete)
   */
  async remove(id: string): Promise<void> {
    await this.findOne(id);

    await this.prisma.productVariant.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
      },
    });
  }
}
