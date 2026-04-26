import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  Product,
  ProductVariant,
  User,
  customer_tier,
  product_status,
  user_role,
} from '@prisma/client';
import { resolvePrice } from 'app/common/helpers/price.util';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { toSlug } from 'common/helpers/string.util';
import { AssetsService } from '../assets/assets.service';
import { InventoryService } from '../inventory/inventory.service';
import { ProductVariantService } from '../product-variant/product-variant.service';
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
    private readonly variantService: ProductVariantService,
    private readonly inventoryService: InventoryService,
  ) {}

  private canAccessInactiveProducts(user?: Pick<User, 'role'> | null): boolean {
    return user?.role === user_role.ADMIN || user?.role === user_role.STAFF;
  }

  /**
   * Create a new product, optionally with variants — fully atomic.
   */
  async create(
    dto: CreateProductDto,
    user: User,
    files?: {
      images?: Express.Multer.File[];
    },
  ): Promise<Product & { variants: ProductVariant[] }> {
    const { variants: variantDtos = [] } = dto;

    // 1. Validations
    const nameExists = await this.checkNameExists(dto.name);
    if (nameExists) {
      throw new ConflictException(
        `Product with name "${dto.name}" already exists`,
      );
    }
    this.validatePrices(
      dto.base_price,
      dto.sale_price,
      dto.wholesale_price,
      dto.cost_price,
    );

    // 2. Resolve relationships
    const category = await this.prisma.category.findUnique({
      where: { id: dto.category_id },
    });
    if (!category || category.is_deleted) {
      throw new NotFoundException('Category not found');
    }

    let brand_name: string | null = null;
    if (dto.brand_id) {
      const brand = await this.prisma.brand.findUnique({
        where: { id: dto.brand_id },
      });
      if (!brand) throw new NotFoundException('Brand not found');
      brand_name = brand.name;
    }

    let connectedTags: { id: string }[] = [];
    if (dto.tags && dto.tags.length > 0) {
      const tags = await this.tagService.findOrCreateTags(dto.tags);
      connectedTags = tags.map((t) => ({ id: t.id }));
    }

    // 3. Handle file uploads
    const slug = toSlug(dto.name);
    const finalImagesKeys = Array.isArray(dto.images)
      ? [...dto.images].filter((i) => typeof i === 'string')
      : [];

    if (files?.images && files.images.length > 0) {
      for (const file of files.images) {
        const uploadRes = await this.assetsService.uploadFile(user, file, {
          folder: 'products',
        });
        finalImagesKeys.push(uploadRes.url);
      }
    }

    // 5. Atomic transaction
    return this.prisma.$transaction(async (tx) => {
      // a. SKU Handling
      let productSku = dto.sku?.trim() || null;
      if (!productSku) {
        productSku =
          await this.generateSkuUseCase.generateSkuWithTransaction(tx);
      }

      // b. Create the Product
      const product = await tx.product.create({
        data: {
          name: dto.name,
          base_price: dto.base_price,
          sale_price: dto.sale_price,
          wholesale_price: dto.wholesale_price,
          cost_price: dto.cost_price,
          description: dto.description,
          short_desc: dto.short_desc,
          weight: dto.weight,
          status: dto.status,
          is_featured: dto.is_featured,
          brand_id: dto.brand_id,
          category_id: dto.category_id,
          brand_name,
          category_name: category.name,
          tags: { connect: connectedTags },
          images: finalImagesKeys,
          slug,
          sku: productSku,
          barcode: dto.barcode?.trim() || null,
          quantity: dto.quantity ?? 0,
        },
      });

      // c. Handle Inventory / Variants
      const createdVariants: ProductVariant[] = [];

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

      // Create variants via ProductVariantService
      for (const vDto of variantDtos) {
        const variant = await this.variantService.create(
          {
            ...vDto,
            product_id: product.id,
          },
          tx,
        );
        createdVariants.push(variant);
      }

      const fullProduct = await tx.product.findUnique({
        where: { id: product.id },
        include: {
          category: true,
          brand: true,
          variants: {
            where: { is_deleted: false },
            include: { inventory: true },
          },
          inventory: true,
          tags: true,
        },
      });

      return this.serializeProduct(fullProduct!, user.customer_tier);
    });
  }

  /**
   * List products with standardized filtering and pagination.
   */
  async findAll(
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ) {
    const { where, skip, take, orderBy } = query;
    const canFilterStatus = this.canAccessInactiveProducts(currentUser);

    const finalWhere = {
      ...where,
      is_deleted: false,
      status:
        canFilterStatus && where.status ? where.status : product_status.ACTIVE,
    };

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where: finalWhere,
        take,
        skip,
        orderBy,
        include: {
          category: { select: { name: true, slug: true } },
          brand: { select: { name: true, slug: true, logo_url: true } },
          tags: { select: { name: true } },
          variants: { where: { is_deleted: false } },
        },
      }),
      this.prisma.product.count({ where: finalWhere }),
    ]);

    return {
      data: data.map((product) =>
        this.serializeProduct(product, currentUser?.customer_tier),
      ),
      pagination: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  /**
   * Get product by ID — excludes deleted products.
   */
  async findOne(
    id: string,
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ): Promise<Product> {
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        is_deleted: false,
        ...(this.canAccessInactiveProducts(currentUser)
          ? {}
          : { status: product_status.ACTIVE }),
      },
      include: {
        category: true,
        brand: true,
        variants: {
          where: { is_deleted: false },
          include: { inventory: true },
        },
        inventory: true,
        tags: true,
        reviews: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.serializeProduct(product, currentUser?.customer_tier);
  }

  /**
   * Get product by slug
   */
  async findBySlug(
    slug: string,
    currentUser?: Pick<User, 'customer_tier' | 'role'> | null,
  ): Promise<Product> {
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: {
          slug,
          is_deleted: false,
          ...(this.canAccessInactiveProducts(currentUser)
            ? {}
            : { status: product_status.ACTIVE }),
        },
        include: {
          category: true,
          brand: true,
          variants: {
            where: { is_deleted: false },
            include: { inventory: true },
          },
          inventory: true,
          tags: true,
          reviews: {
            where: {
              is_approved: true,
            },
            include: {
              customer: {
                select: {
                  username: true,
                },
              },
              review_images: {
                include: {
                  asset: {
                    select: {
                      path: true,
                    },
                  },
                },
              },
            },
            orderBy: {
              created_at: 'desc',
            },
          },
        },
      });

      if (!product) {
        throw new NotFoundException(`Product with slug "${slug}" not found`);
      }
      await tx.product.update({
        where: { id: product.id },
        data: { view_count: { increment: 1 } },
      });

      return this.serializeProduct(product, currentUser?.customer_tier);
    });
  }

  /**
   * Update product
   */
  async update(
    id: string,
    dto: UpdateProductDto,
    user: User,
    files?: {
      images?: Express.Multer.File[];
    },
  ): Promise<Product> {
    const product = await this.findOne(id, user);

    // Business Logic: Price & Conflict validation
    this.validatePrices(
      dto.base_price ?? Number(product.base_price),
      dto.sale_price ??
        (product.sale_price ? Number(product.sale_price) : undefined),
      dto.wholesale_price ??
        (product.wholesale_price ? Number(product.wholesale_price) : undefined),
      dto.cost_price ??
        (product.cost_price ? Number(product.cost_price) : undefined),
    );

    // Sanitize unique fields: treat empty strings as null
    const name = dto.name?.trim() || undefined;
    const sku = dto.sku?.trim() || null;
    const barcode = dto.barcode?.trim() || null;
    let slug = dto.slug?.trim() || undefined;

    // If name changed but slug didn't come from DTO, regenerate slug
    if (name && name !== product.name && !dto.slug) {
      slug = toSlug(name);
    }

    // Comprehensive Conflict Checks
    if (name && name !== product.name) {
      const existing = await this.prisma.product.findFirst({
        where: { name, is_deleted: false, id: { not: id } },
      });
      if (existing) {
        throw new ConflictException(
          `Product with name "${name}" already exists`,
        );
      }
    }

    if (slug && slug !== product.slug) {
      const existing = await this.prisma.product.findFirst({
        where: { slug, is_deleted: false, id: { not: id } },
      });
      if (existing) {
        throw new ConflictException(
          `Product with slug "${slug}" already exists`,
        );
      }
    }

    if (sku && sku !== product.sku) {
      const existing = await this.prisma.product.findFirst({
        where: { sku, is_deleted: false, id: { not: id } },
      });
      if (existing) {
        throw new ConflictException(`Product with sku "${sku}" already exists`);
      }
    }

    if (barcode && barcode !== product.barcode) {
      const existing = await this.prisma.product.findFirst({
        where: { barcode, is_deleted: false, id: { not: id } },
      });
      if (existing) {
        throw new ConflictException(
          `Product with barcode "${barcode}" already exists`,
        );
      }
    }

    // Resolve relationships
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
      if (!brand) throw new NotFoundException('Brand not found');
      brand_name = brand.name;
    }

    // 3. Handle file uploads (only if files are provided)
    const finalImagesKeys = Array.isArray(dto.images)
      ? [...dto.images].filter((i) => typeof i === 'string')
      : [];

    if (files?.images && files.images.length > 0) {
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

    return this.prisma.$transaction(async (tx) => {
      // 4. Update Product
      await tx.product.update({
        where: { id },
        data: {
          name,
          base_price: dto.base_price,
          sale_price: dto.sale_price,
          wholesale_price: dto.wholesale_price,
          cost_price: dto.cost_price,
          description: dto.description,
          short_desc: dto.short_desc,
          weight: dto.weight,
          status: dto.status,
          is_featured: dto.is_featured,
          ...((dto.images || (files?.images && files.images.length > 0)) && {
            images: finalImagesKeys,
          }),
          slug,
          sku,
          barcode,
          ...(dto.category_id && {
            category_id: dto.category_id,
            category_name,
          }),
          ...(dto.brand_id && { brand_id: dto.brand_id, brand_name }),
          ...(resolvedTags && {
            tags: { set: [], connect: resolvedTags },
          }),
          ...(dto.quantity !== undefined && { quantity: dto.quantity }),
        },
      });

      // 5. Update Inventory (Injected via Service)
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

      // 6. Return fresh product with all relations
      const freshProduct = await tx.product.findUnique({
        where: { id },
        include: {
          category: true,
          brand: true,
          variants: {
            where: { is_deleted: false },
            include: { inventory: true },
          },
          inventory: true,
          tags: true,
        },
      });

      return this.serializeProduct(freshProduct!, user.customer_tier);
    });
  }

  /**
   * Soft-delete a product
   */
  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    const deletedAt = new Date();
    const tag = `_del_${Date.now()}`;

    await this.prisma.$transaction(async (tx) => {
      // 1. Product
      await tx.product.update({
        where: { id },
        data: {
          is_deleted: true,
          deleted_at: deletedAt,
          name: `${product.name}${tag}`,
          slug: `${product.slug}${tag}`,
          sku: product.sku ? `${product.sku}${tag}` : undefined,
        },
      });

      // 2. Variants (modular deletion logic)
      const activeVariants = await tx.productVariant.findMany({
        where: { product_id: id, is_deleted: false },
        select: { id: true, sku: true, name: true },
      });

      await Promise.all(
        activeVariants.map((v) =>
          tx.productVariant.update({
            where: { id: v.id },
            data: {
              is_deleted: true,
              deleted_at: deletedAt,
              sku: `${v.sku}${tag}`,
              name: `${v.name} (DELETED)`,
            },
          }),
        ),
      );
    });
  }

  async getProductsPopular() {
    const topProducts = await this.prisma.product.findMany({
      where: {
        is_deleted: false,
        view_count: { gt: 5 },
      },
      select: {
        name: true,
        category_name: true,
      },
      orderBy: { view_count: 'desc' },
      take: 20,
    });

    const suggestions = new Set<string>();

    topProducts.forEach((p) => {
      if (p.name) suggestions.add(p.name);
      if (p.category_name) suggestions.add(p.category_name);
    });

    return Array.from(suggestions).slice(0, 10);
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

    let stock_level = product.quantity || 0;
    product.variants.forEach((v) => {
      stock_level += v.quantity || 0;
    });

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

    return {
      view_count: product.view_count,
      sold_count: orderItems._sum.quantity || 0,
      total_revenue: Number(orderItems._sum.total_price || 0),
      stock_level,
      avg_rating: reviews._avg.rating || 0,
      total_reviews: reviews._count.id,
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
   * Price validation
   */
  private validatePrices(
    base: number,
    sale?: number,
    wholesale?: number,
    cost?: number,
  ) {
    if (base < 0) {
      throw new BadRequestException('Base price must be at least 0');
    }
    if (sale !== undefined && sale !== null && sale >= base) {
      throw new BadRequestException('Sale price must be lower than base price');
    }
    if (wholesale !== undefined && wholesale !== null && wholesale >= base) {
      throw new BadRequestException(
        'Wholesale price must be lower than base price',
      );
    }
    if (cost !== undefined && cost !== null && cost > base) {
      throw new BadRequestException(
        'Cost price cannot be higher than base price',
      );
    }
  }

  private serializeProduct<
    T extends {
      base_price: Prisma.Decimal | number;
      sale_price: Prisma.Decimal | number | null;
      wholesale_price: Prisma.Decimal | number | null;
      variants: Array<{
        price: Prisma.Decimal | number;
        wholesale_price?: Prisma.Decimal | number | null;
      }>;
    },
  >(product: T, customerTier?: customer_tier | null) {
    const resolvedPrice = resolvePrice({
      basePrice: product.base_price,
      salePrice: product.sale_price,
      wholesalePrice: product.wholesale_price,
      customerTier,
    });

    return {
      ...product,
      display_price: resolvedPrice.display_price,
      display_compare_price: resolvedPrice.display_compare_price,
      price_tier: resolvedPrice.price_tier,
      variants: product.variants.map((variant) => {
        const variantResolvedPrice = resolvePrice({
          basePrice: product.base_price,
          salePrice: product.sale_price,
          wholesalePrice: product.wholesale_price,
          variantPrice: variant.price,
          variantWholesalePrice: variant.wholesale_price,
          customerTier,
        });

        return {
          ...variant,
          display_price: variantResolvedPrice.display_price,
          display_compare_price: variantResolvedPrice.display_compare_price,
          price_tier: variantResolvedPrice.price_tier,
        };
      }),
    };
  }

  /**
   * Get global product statistics (summary for list view)
   */
  async getGlobalStats() {
    const stats = await this.inventoryService.getStats();

    const [totalProducts, activeProducts] = await Promise.all([
      this.prisma.product.count({ where: { is_deleted: false } }),
      this.prisma.product.count({
        where: { is_deleted: false, status: 'ACTIVE' },
      }),
    ]);

    return {
      total_products: totalProducts,
      active_products: activeProducts,
      low_stock_count: stats.data.low_stock_items,
      out_of_stock_count: stats.data.out_of_stock_items,
      total_inventory: stats.data.total_quantity,
    };
  }
}
