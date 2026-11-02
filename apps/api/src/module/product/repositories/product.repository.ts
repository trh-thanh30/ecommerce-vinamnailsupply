import { Injectable } from '@nestjs/common';
import {
  coupon_rule_type,
  discount_target,
  order_status,
  Prisma,
  product_status,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findCategoryById(id: string, client: DbClient = this.prisma) {
    return client.category.findUnique({ where: { id } });
  }

  findBrandById(id: string, client: DbClient = this.prisma) {
    return client.brand.findUnique({ where: { id } });
  }

  findExistingByName(name: string, excludeId?: string) {
    return this.prisma.product.findFirst({
      where: {
        name,
        is_deleted: false,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  findConflictByField(
    field: 'name' | 'slug' | 'sku' | 'barcode',
    value: string,
    excludeId?: string,
  ) {
    return this.prisma.product.findFirst({
      where: {
        [field]: value,
        is_deleted: false,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  create(data: Prisma.ProductCreateInput, client: DbClient = this.prisma) {
    return client.product.create({ data });
  }

  update(
    id: string,
    data: Prisma.ProductUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.product.update({ where: { id }, data });
  }

  findHardDeleteContext(id: string, client: DbClient = this.prisma) {
    return client.product.findUnique({
      where: { id },
      select: {
        id: true,
        images: true,
        variants: {
          select: {
            image_url: true,
          },
        },
        reviews: {
          select: {
            images: true,
          },
        },
      },
    });
  }

  async hardDelete(id: string, client: DbClient = this.prisma) {
    await client.cartItem.deleteMany({ where: { product_id: id } });
    await client.comboItem.deleteMany({ where: { product_id: id } });
    await client.review.deleteMany({ where: { product_id: id } });
    await client.product.delete({ where: { id } });
  }

  findFullById(id: string, client: DbClient = this.prisma) {
    return client.product.findUnique({
      where: { id },
      include: {
        category: true,
        tax_category: true,
        brand: true,
        variants: {
          where: { is_deleted: false },
          include: { inventory: true },
        },
        inventory: true,
        tags: true,
      },
    });
  }

  findOneForAccess(
    id: string,
    canAccessInactive: boolean,
    client: DbClient = this.prisma,
  ) {
    return client.product.findFirst({
      where: {
        id,
        is_deleted: false,
        ...(canAccessInactive ? {} : { status: product_status.ACTIVE }),
      },
      include: {
        category: true,
        tax_category: true,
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
  }

  findBySlugForAccess(
    slug: string,
    canAccessInactive: boolean,
    client: DbClient = this.prisma,
  ) {
    return client.product.findFirst({
      where: {
        slug,
        is_deleted: false,
        ...(canAccessInactive ? {} : { status: product_status.ACTIVE }),
      },
      include: {
        category: true,
        tax_category: true,
        brand: true,
        variants: {
          where: { is_deleted: false },
          include: { inventory: true },
        },
        inventory: true,
        tags: true,
        reviews: {
          where: { is_approved: true },
          include: {
            customer: { select: { username: true } },
            review_images: {
              include: { asset: { select: { path: true } } },
            },
          },
          orderBy: { created_at: 'desc' },
        },
      },
    });
  }

  findRelatedProductSource(id: string, canAccessInactive: boolean) {
    return this.prisma.product.findFirst({
      where: {
        id,
        is_deleted: false,
        ...(canAccessInactive ? {} : { status: product_status.ACTIVE }),
      },
      select: { id: true, category_id: true },
    });
  }

  findActiveCategoryRelations() {
    return this.prisma.category.findMany({
      where: { is_active: true, is_deleted: false },
      select: { id: true, parent_id: true, sort_order: true },
      orderBy: [{ sort_order: 'asc' }, { id: 'asc' }],
    });
  }

  findRelatedProducts(params: {
    categoryIds?: string[];
    excludeProductIds: string[];
    take: number;
  }) {
    return this.prisma.product.findMany({
      where: {
        id: { notIn: params.excludeProductIds },
        is_deleted: false,
        status: product_status.ACTIVE,
        ...(params.categoryIds
          ? { category_id: { in: params.categoryIds } }
          : {}),
      },
      take: params.take,
      orderBy: [
        { is_featured: 'desc' },
        { sold_count: 'desc' },
        { view_count: 'desc' },
        { created_at: 'desc' },
      ],
      include: {
        category: { select: { name: true, slug: true } },
        tax_category: true,
        brand: { select: { name: true, slug: true, logo_url: true } },
        tags: { select: { name: true } },
        variants: { where: { is_deleted: false } },
      },
    });
  }

  findActiveQuantityDiscountForProduct(productId: string) {
    const now = new Date();

    return this.prisma.coupon.findFirst({
      where: {
        is_active: true,
        rule_type: coupon_rule_type.QUANTITY_TIER,
        target: discount_target.PRODUCT,
        products: { some: { id: productId } },
        quantity_tiers: { some: {} },
        AND: [
          {
            OR: [{ start_at: null }, { start_at: { lte: now } }],
          },
          {
            OR: [{ end_at: null }, { end_at: { gte: now } }],
          },
        ],
      },
      include: {
        quantity_tiers: {
          orderBy: { min_quantity: 'asc' },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  list(params: {
    where: Prisma.ProductWhereInput;
    skip: number;
    take: number;
    orderBy:
      | Prisma.ProductOrderByWithRelationInput
      | Prisma.ProductOrderByWithRelationInput[];
  }) {
    const { where, skip, take, orderBy } = params;
    return Promise.all([
      this.findListProducts({ where, take, skip, orderBy }),
      this.prisma.product.count({ where }),
    ]);
  }

  findHomepageProducts(params: {
    where: Prisma.ProductWhereInput;
    take: number;
    orderBy: Prisma.ProductOrderByWithRelationInput[];
  }) {
    return this.findListProducts({ ...params, skip: 0 });
  }

  listFeed(params: {
    where: Prisma.ProductWhereInput;
    continuation?: Prisma.ProductWhereInput;
    take: number;
    orderBy: Prisma.ProductOrderByWithRelationInput[];
  }) {
    const { where, continuation, take, orderBy } = params;
    const pageWhere: Prisma.ProductWhereInput = continuation
      ? { AND: [where, continuation] }
      : where;

    return Promise.all([
      this.findListProducts({
        where: pageWhere,
        take,
        skip: 0,
        orderBy,
      }),
      this.prisma.product.count({ where }),
    ]);
  }

  findPricingCandidates(where: Prisma.ProductWhereInput) {
    return this.prisma.product.findMany({
      where,
      select: {
        id: true,
        base_price: true,
        sale_price: true,
        wholesale_price: true,
        variants: {
          where: { is_deleted: false },
          select: {
            price: true,
            wholesale_price: true,
            quantity: true,
            is_active: true,
          },
        },
      },
    });
  }

  findProductsByIdsForList(productIds: string[]) {
    if (productIds.length === 0) return Promise.resolve([]);

    return this.findListProducts({
      where: { id: { in: productIds } },
      skip: 0,
      take: productIds.length,
      orderBy: { id: 'asc' },
    });
  }

  private findListProducts(params: {
    where: Prisma.ProductWhereInput;
    skip: number;
    take: number;
    orderBy:
      | Prisma.ProductOrderByWithRelationInput
      | Prisma.ProductOrderByWithRelationInput[];
  }) {
    return this.prisma.product.findMany({
      ...params,
      include: {
        category: { select: { name: true, slug: true } },
        tax_category: true,
        brand: { select: { name: true, slug: true, logo_url: true } },
        tags: { select: { name: true } },
        variants: { where: { is_deleted: false } },
      },
    });
  }

  findActiveVariantsForProduct(
    productId: string,
    client: DbClient = this.prisma,
  ) {
    return client.productVariant.findMany({
      where: { product_id: productId, is_deleted: false },
      select: { id: true, sku: true, name: true },
    });
  }

  findPopularSuggestions() {
    return this.prisma.product.findMany({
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
  }

  incrementViewCount(id: string) {
    return this.prisma.product.update({
      where: { id },
      data: { view_count: { increment: 1 } },
    });
  }

  findStatsProduct(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: {
        inventory: true,
        variants: {
          include: { inventory: true },
        },
      },
    });
  }

  aggregateOrderItems(productId: string) {
    return this.prisma.orderItem.aggregate({
      where: {
        product_id: productId,
        order: {
          status: {
            in: [
              order_status.DELIVERED,
              order_status.SHIPPING,
              order_status.PROCESSING,
              order_status.CONFIRMED,
            ],
          },
        },
      },
      _sum: {
        quantity: true,
        total_price: true,
      },
    });
  }

  aggregateApprovedReviews(productId: string) {
    return this.prisma.review.aggregate({
      where: {
        product_id: productId,
        is_approved: true,
      },
      _avg: { rating: true },
      _count: { id: true },
    });
  }

  countProducts(where: Prisma.ProductWhereInput) {
    return this.prisma.product.count({ where });
  }

  /**
   * Recursively collect all descendant category IDs (BFS).
   * Given a categoryId, returns [categoryId, ...all child ids, ...grandchild ids, ...].
   */
  async findAllDescendantCategoryIds(categoryId: string): Promise<string[]> {
    const collected: string[] = [categoryId];
    const queue: string[] = [categoryId];

    while (queue.length > 0) {
      const currentIds = queue.splice(0, queue.length);
      const children = await this.prisma.category.findMany({
        where: { parent_id: { in: currentIds }, is_deleted: false },
        select: { id: true },
      });
      const childIds = children.map((c) => c.id);
      if (childIds.length > 0) {
        collected.push(...childIds);
        queue.push(...childIds);
      }
    }

    return collected;
  }
}
