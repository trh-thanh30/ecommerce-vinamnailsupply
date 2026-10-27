import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;
type CategoryPathNode = {
  id: string;
  name: string;
  parent_id: string | null;
};

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    data: Prisma.CategoryUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.category.create({ data });
  }

  update(
    id: string,
    data: Prisma.CategoryUncheckedUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.category.update({ where: { id }, data });
  }

  hardDelete(id: string, client: DbClient = this.prisma) {
    return client.category.delete({ where: { id } });
  }

  updateMany(
    where: Prisma.CategoryWhereInput,
    data: Prisma.CategoryUncheckedUpdateManyInput,
    client: DbClient = this.prisma,
  ) {
    return client.category.updateMany({ where, data });
  }

  findById(id: string, client: DbClient = this.prisma) {
    return client.category.findUnique({ where: { id } });
  }

  findOneWithChildren(id: string, client: DbClient = this.prisma) {
    return client.category.findUnique({
      where: { id },
      include: {
        children: {
          where: { is_deleted: false },
          select: { id: true },
        },
      },
    });
  }

  findBySlug(slug: string) {
    return this.prisma.category.findFirst({
      where: { slug, is_deleted: false },
    });
  }

  findBySlugValue(slug: string) {
    return this.prisma.category.findFirst({
      where: { slug, is_deleted: false },
    });
  }

  findExistingByName(name: string, excludeId?: string) {
    return this.prisma.category.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
        is_deleted: false,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  findChildParentInfo(id: string, client: DbClient = this.prisma) {
    return client.category.findUnique({
      where: { id },
      select: { parent_id: true, name: true },
    });
  }

  async list(query: Prisma.CategoryFindManyArgs) {
    const where: Prisma.CategoryWhereInput = {
      AND: [query.where ?? {}, { is_deleted: false }],
    };

    const [data, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        include: {
          parent: true,
          children: {
            where: { is_deleted: false },
            include: {
              _count: {
                select: { products: true },
              },
            },
          },
        },
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
      }),
      this.prisma.category.count({ where }),
    ]);

    // Enrich each category with recursive product count (includes subcategories)
    const enrichedData = await Promise.all(
      data.map(async (category) => {
        const descendantIds = await this.collectDescendantIds(category.id);
        const products = await this.prisma.product.count({
          where: { category_id: { in: descendantIds }, is_deleted: false },
        });

        // Also enrich each child with its own recursive product count
        const enrichedChildren = await Promise.all(
          (category.children ?? []).map(async (child) => {
            const childDescendantIds = await this.collectDescendantIds(
              child.id,
            );
            const childProducts = await this.prisma.product.count({
              where: {
                category_id: { in: childDescendantIds },
                is_deleted: false,
              },
            });
            return { ...child, _count: { products: childProducts } };
          }),
        );

        return {
          ...category,
          children: enrichedChildren,
          _count: { products },
        };
      }),
    );

    return [enrichedData, total] as const;
  }

  /**
   * BFS: collect this category's ID + all descendant category IDs.
   * Used for recursive product count queries.
   */
  private async collectDescendantIds(categoryId: string): Promise<string[]> {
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

  groupByActiveStatus() {
    return this.prisma.category.groupBy({
      by: ['is_active'],
      where: { is_deleted: false },
      _count: { _all: true },
    });
  }

  findAllForTree() {
    return this.prisma.category.findMany({
      where: { is_deleted: false },
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { sort_order: 'asc' },
    });
  }

  async getCategoryPathMap() {
    const categories = await this.prisma.category.findMany({
      where: { is_deleted: false },
      select: {
        id: true,
        name: true,
        parent_id: true,
      },
    });
    const categoryMap = new Map(
      categories.map((category) => [category.id, category]),
    );

    return new Map(
      categories.map((category) => [
        category.id,
        this.categoryPath(category.id, categoryMap),
      ]),
    );
  }

  countProducts(categoryId: string) {
    return this.prisma.product.count({
      where: { category_id: categoryId, is_deleted: false },
    });
  }

  countAllProducts(categoryId: string) {
    return this.prisma.product.count({
      where: { category_id: categoryId },
    });
  }

  findAllProductIds(categoryId: string) {
    return this.prisma.product.findMany({
      where: { category_id: categoryId },
      select: { id: true },
    });
  }

  countChildren(categoryId: string) {
    return this.prisma.category.count({
      where: { parent_id: categoryId, is_deleted: false },
    });
  }

  countAllChildren(categoryId: string) {
    return this.prisma.category.count({
      where: { parent_id: categoryId },
    });
  }

  private categoryPath(
    categoryId: string,
    categoryMap: Map<string, CategoryPathNode>,
  ) {
    const names: string[] = [];
    const seen = new Set<string>();
    let current = categoryMap.get(categoryId);

    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      names.unshift(current.name);
      current = current.parent_id
        ? categoryMap.get(current.parent_id)
        : undefined;
    }

    return names.join(' > ');
  }
}
