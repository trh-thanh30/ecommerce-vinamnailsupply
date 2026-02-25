import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Product } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { toSlug } from 'common/helpers/string.util';
import { AssetsService } from '../assets/assets.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assetsService: AssetsService,
  ) {}

  /**
   * Create a new product
   */
  async create(dto: CreateProductDto): Promise<Product> {
    const slug = dto.slug || toSlug(dto.name);

    // Validate prices
    this.validatePrices(dto.base_price, dto.sale_price, dto.cost_price);

    // Check slug uniqueness
    const existing = await this.prisma.product.findFirst({
      where: { slug, is_deleted: false },
    });
    if (existing) {
      throw new ConflictException(`Product with slug "${slug}" already exists`);
    }

    // Check SKU uniqueness if provided
    if (dto.sku) {
      const existingSku = await this.prisma.product.findFirst({
        where: { sku: dto.sku, is_deleted: false },
      });
      if (existingSku) {
        throw new ConflictException(
          `Product with SKU "${dto.sku}" already exists`,
        );
      }
    }

    // Check category exists
    const category = await this.prisma.category.findUnique({
      where: { id: dto.category_id },
    });
    if (!category || category.is_deleted) {
      throw new NotFoundException('Category not found');
    }

    return this.prisma.product.create({
      data: {
        ...dto,
        slug,
        // Auto-create inventory record if no variants (we'll handle variants later)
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
   * List products with standardized filtering and pagination
   */
  async findAll(query: {
    where: Record<string, any>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>;
  }) {
    const { where, skip, take, orderBy } = query;

    const finalWhere = {
      ...where,
      is_deleted: false,
    };

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where: finalWhere,
        take,
        skip,
        orderBy,
        include: {
          category: {
            select: { name: true, slug: true },
          },
        },
      }),
      this.prisma.product.count({ where: finalWhere }),
    ]);

    return { data, total };
  }

  /**
   * Get product by ID
   */
  async findOne(id: string): Promise<Product> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        variants: true,
        inventory: true,
      },
    });

    if (!product || product.is_deleted) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  /**
   * Get product by slug
   */
  async findBySlug(slug: string): Promise<Product> {
    const product = await this.prisma.product.findFirst({
      where: { slug, is_deleted: false },
      include: {
        category: true,
        variants: true,
        inventory: true,
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with slug "${slug}" not found`);
    }

    return product;
  }

  /**
   * Update product
   */
  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    // Validate prices if updated
    this.validatePrices(
      dto.base_price ?? Number(product.base_price),
      dto.sale_price ??
        (product.sale_price ? Number(product.sale_price) : undefined),
      dto.cost_price ??
        (product.cost_price ? Number(product.cost_price) : undefined),
    );

    if (dto.slug && dto.slug !== product.slug) {
      const existing = await this.prisma.product.findFirst({
        where: { slug: dto.slug, is_deleted: false, id: { not: id } },
      });
      if (existing) {
        throw new ConflictException(
          `Product with slug "${dto.slug}" already exists`,
        );
      }
    }

    if (dto.category_id && dto.category_id !== product.category_id) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.category_id },
      });
      if (!category || category.is_deleted) {
        throw new NotFoundException('Category not found');
      }
    }

    return this.prisma.product.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * Delete product (soft delete)
   */
  async remove(id: string): Promise<void> {
    await this.findOne(id);

    await this.prisma.product.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        // Also soft delete variants
        variants: {
          updateMany: {
            where: { is_deleted: false },
            data: {
              is_deleted: true,
              deleted_at: new Date(),
            },
          },
        },
      },
    });
  }

  /**
   * Increment view count
   */
  async incrementViewCount(id: string): Promise<void> {
    await this.prisma.product.update({
      where: { id },
      data: {
        view_count: { increment: 1 },
      },
    });
  }

  /**
   * Price validation logic
   */
  private validatePrices(base: number, sale?: number, cost?: number) {
    if (base < 0) {
      throw new BadRequestException('Base price must be at least 0');
    }
    if (sale !== undefined && sale !== null && sale >= base) {
      throw new BadRequestException('Sale price must be lower than base price');
    }
    if (cost !== undefined && cost !== null && cost > base) {
      throw new BadRequestException(
        'Cost price cannot be higher than base price',
      );
    }
  }
}
