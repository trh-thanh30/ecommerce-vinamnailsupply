import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Product, User } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { toSlug } from 'common/helpers/string.util';
import { AssetsService } from '../assets/assets.service';
import { TagService } from '../tag/tag.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

import { GenerateProductSkuUseCase } from './use-cases/generate-sku.use-case';

@Injectable()
export class ProductService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assetsService: AssetsService,
    private readonly generateSkuUseCase: GenerateProductSkuUseCase,
    private readonly tagService: TagService,
  ) {}

  /**
   * Create a new product
   */
  async create(
    dto: CreateProductDto,
    user: User,
    files?: {
      thumbnail?: Express.Multer.File[];
      images?: Express.Multer.File[];
    },
  ): Promise<Product> {
    const slug = toSlug(dto.name);

    const exitingName = await this.checkNameExists(dto.name);
    if (exitingName) {
      throw new ConflictException(
        `Product with name "${dto.name}" already exists`,
      );
    }

    // Validate prices
    this.validatePrices(dto.base_price, dto.sale_price, dto.cost_price);

    // Check SKU uniqueness if provided, otherwise generate one
    let sku = dto.sku?.trim() || null;
    if (sku) {
      const existingSku = await this.prisma.product.findFirst({
        where: { sku, is_deleted: false },
      });
      if (existingSku) {
        throw new ConflictException(`Product with SKU "${sku}" already exists`);
      }
    } else {
      sku = await this.generateSkuUseCase.generateSku();
    }

    // Check category exists
    const category = await this.prisma.category.findUnique({
      where: { id: dto.category_id },
    });
    if (!category || category.is_deleted) {
      throw new NotFoundException('Category not found');
    }

    // Check brand exists and get its name for snapshotting
    let brand_name: string | null = null;
    if (dto.brand_id) {
      const brand = await this.prisma.brand.findUnique({
        where: { id: dto.brand_id },
      });
      if (!brand) {
        throw new NotFoundException('Brand not found');
      }
      brand_name = brand.name;
    }

    // Process Tags
    let connectedTags: { id: string }[] = [];
    if (dto.tags && dto.tags.length > 0) {
      const tags = await this.tagService.findOrCreateTags(dto.tags);
      connectedTags = tags.map((t) => ({ id: t.id }));
    }

    // Process Images
    let finalThumbnailUrl = dto.thumbnail_url || null;
    const finalImagesKeys = Array.isArray(dto.images)
      ? [...dto.images].filter((i) => typeof i === 'string')
      : [];

    if (files?.thumbnail?.[0]) {
      const uploadRes = await this.assetsService.uploadFile(
        user,
        files.thumbnail[0],
        {
          folder: 'products',
        },
      );
      finalThumbnailUrl = uploadRes.url;
    }

    if (files?.images && files.images.length > 0) {
      for (const file of files.images) {
        const uploadRes = await this.assetsService.uploadFile(user, file, {
          folder: 'products',
        });
        finalImagesKeys.push(uploadRes.url);
      }
    }

    // Remove tags and inventory fields from the standard dto object spread
    // to avoid Prisma typing conflict and correctly structure the payload.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { tags, is_tracking, min_quantity, quantity, ...dtoWithoutTags } =
      dto;

    return this.prisma.product.create({
      data: {
        ...dtoWithoutTags,
        brand_name,
        category_name: category.name,
        tags: { connect: connectedTags },
        thumbnail_url: finalThumbnailUrl,
        images: finalImagesKeys,
        slug,
        sku,
        barcode: dto.barcode?.trim() || null,
        // Auto-create inventory record
        inventory: {
          create: {
            quantity: quantity ?? 0,
            reserved: 0,
            min_quantity: min_quantity ?? 5,
            is_tracking: is_tracking ?? false,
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
          brand: {
            select: { name: true, slug: true, logo_url: true },
          },
          inventory: true,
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
        brand: true,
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
        brand: true,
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

    let category_name = product.category_name;
    if (dto.category_id && dto.category_id !== product.category_id) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.category_id },
      });
      if (!category || category.is_deleted) {
        throw new NotFoundException('Category not found');
      }
      category_name = category.name;
    }

    let brand_name = product.brand_name;
    if (dto.brand_id && dto.brand_id !== product.brand_id) {
      const brand = await this.prisma.brand.findUnique({
        where: { id: dto.brand_id },
      });
      if (!brand) {
        throw new NotFoundException('Brand not found');
      }
      brand_name = brand.name;
    }

    const { tags, is_tracking, min_quantity, quantity, ...dtoWithoutTags } =
      dto;

    return this.prisma.product.update({
      where: { id },
      data: {
        ...dtoWithoutTags,
        brand_name,
        category_name,
        // Handle tags if provided
        ...(tags && {
          tags: {
            set: [], // Clear existing tags
            connect: (await this.tagService.findOrCreateTags(tags)).map(
              (t) => ({ id: t.id }),
            ),
          },
        }),
        // Handle inventory updates
        inventory: {
          upsert: {
            create: {
              quantity: quantity ?? 0,
              reserved: 0,
              min_quantity: min_quantity ?? 5,
              is_tracking: is_tracking ?? false,
            },
            update: {
              ...(quantity !== undefined && { quantity }),
              ...(min_quantity !== undefined && { min_quantity }),
              ...(is_tracking !== undefined && { is_tracking }),
            },
          },
        },
      },
    });
  }

  /**
   * Delete product (soft delete)
   */
  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    const timestamp = Date.now();

    await this.prisma.product.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        name: `${product.name}_deleted_${timestamp}`,
        slug: `${product.slug}-deleted-${timestamp}`,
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
   * Get product statistics
   */
  async getProductStats(id: string): Promise<any> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        inventory: true,
        variants: {
          include: {
            inventory: true,
          },
        },
      },
    });

    if (!product || product.is_deleted) {
      throw new NotFoundException('Product not found');
    }

    // 1. View Count (directly from product)
    const view_count = product.view_count;

    // 2. Stock Level (sum of all inventories)
    let stock_level = product.inventory?.quantity || 0;
    product.variants.forEach((v) => {
      stock_level += v.inventory?.quantity || 0;
    });

    // 3. Sold Count & Total Revenue (from OrderItems)
    const orderItems = await this.prisma.orderItem.aggregate({
      where: {
        product_id: id,
        order: {
          status: {
            in: ['DELIVERED', 'SHIPPING', 'PROCESSING', 'CONFIRMED'],
          },
        },
      },
      _sum: {
        quantity: true,
        total_price: true,
      },
    });

    const sold_count = orderItems._sum.quantity || 0;
    const total_revenue = Number(orderItems._sum.total_price || 0);

    // 4. Rating Statistics (from Reviews)
    const reviews = await this.prisma.review.aggregate({
      where: {
        product_id: id,
        is_approved: true,
      },
      _avg: {
        rating: true,
      },
      _count: {
        id: true,
      },
    });

    const avg_rating = reviews._avg.rating || 0;
    const total_reviews = reviews._count.id;

    return {
      view_count,
      sold_count,
      total_revenue,
      stock_level,
      avg_rating,
      total_reviews,
    };
  }

  /**
   * Check if product name exists
   */
  async checkNameExists(name: string, excludeId?: string): Promise<boolean> {
    const existing = await this.prisma.product.findFirst({
      where: {
        name,
        is_deleted: false,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });

    return !!existing;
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

  /**
   * Get global product statistics (summary for list view)
   */
  async getGlobalStats() {
    const [totalProducts, activeProducts, inventoryStats] = await Promise.all([
      this.prisma.product.count({ where: { is_deleted: false } }),
      this.prisma.product.count({
        where: { is_deleted: false, status: 'ACTIVE' },
      }),
      this.prisma.inventory.aggregate({
        _sum: {
          quantity: true,
        },
      }),
    ]);

    // Low stock count: products with total quantity < min_quantity
    // This is more complex since inventory is per-variant.
    // Simplifying for now: count inventory records where quantity < min_quantity
    const lowStockCount = await this.prisma.inventory.count({
      where: {
        quantity: { lt: this.prisma.inventory.fields.min_quantity },
        is_tracking: true,
      },
    });

    const outOfStockCount = await this.prisma.inventory.count({
      where: {
        quantity: 0,
        is_tracking: true,
      },
    });

    return {
      total_products: totalProducts,
      active_products: activeProducts,
      low_stock_count: lowStockCount,
      out_of_stock_count: outOfStockCount,
      total_inventory: inventoryStats._sum.quantity || 0,
    };
  }
}
