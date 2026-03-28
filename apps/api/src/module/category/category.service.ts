import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Category, Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { toSlug } from 'common/helpers/string.util';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new category
   */
  async create(dto: CreateCategoryDto): Promise<Category> {
    const { child_ids, ...data } = dto;
    const slug = toSlug(dto.name);

    // check if name exists
    const existingByName = await this.checkNameExists(dto.name);
    if (existingByName) {
      throw new ConflictException(
        `Category with name "${dto.name}" already exists`,
      );
    }

    // Check if slug exists (ignoring soft-deleted ones)
    const existing = await this.prisma.category.findFirst({
      where: { slug, is_deleted: false },
    });

    if (existing) {
      throw new ConflictException(
        `Category with slug "${slug}" already exists`,
      );
    }

    // Validate parent_id if provided
    if (dto.parent_id) {
      const parent = await this.prisma.category.findUnique({
        where: { id: dto.parent_id },
      });
      if (!parent || parent.is_deleted) {
        throw new NotFoundException('Parent category not found');
      }
    }

    const category = await this.prisma.category.create({
      data: {
        ...data,
        slug,
      },
    });

    if (child_ids && child_ids.length > 0) {
      // Check for circular dependency and sibling relationship for each child
      for (const childId of child_ids) {
        if (dto.parent_id) {
          await this.checkCircular(childId, dto.parent_id);

          const child = await this.prisma.category.findUnique({
            where: { id: childId },
            select: { parent_id: true, name: true },
          });
          if (child?.parent_id === dto.parent_id) {
            throw new BadRequestException(
              `Category "${child.name}" is already a sibling and cannot be a child`,
            );
          }
        }
      }

      await this.prisma.category.updateMany({
        where: { id: { in: child_ids } },
        data: { parent_id: category.id },
      });
    }

    return category;
  }

  /**
   * List categories with standardized filtering and pagination
   */

  async findAll(query: Prisma.CategoryFindManyArgs) {
    const where: Prisma.CategoryWhereInput = {
      AND: [query.where ?? {}, { is_deleted: false }],
    };

    const [data, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        include: {
          parent: true,
          children: true,
        },
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
      }),
      this.prisma.category.count({
        where,
      }),
    ]);

    return {
      data,
      pagination: {
        total,
        page:
          query.skip !== undefined && query.take !== undefined
            ? Math.floor(query.skip / query.take) + 1
            : 1,
        limit: query.take ?? 10,
        totalPages: query.take ? Math.ceil(total / query.take) : 1,
      },
    };
  }

  /**
   * Get category stats (total, active, inactive) from all DB records
   */
  async getStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
  }> {
    const groups = await this.prisma.category.groupBy({
      by: ['is_active'],
      where: { is_deleted: false },
      _count: { _all: true },
    });

    const active = groups.find((g) => g.is_active)?._count._all ?? 0;
    const inactive =
      groups.find((g) => g.is_active === false)?._count._all ?? 0;

    return { total: active + inactive, active, inactive };
  }

  /**
   * Get categories as a hierarchical tree
   */
  async getTree(): Promise<any[]> {
    const allCategories = await this.prisma.category.findMany({
      where: { is_deleted: false },
      orderBy: { sort_order: 'asc' },
    });

    return this.buildTree(allCategories);
  }

  /**
   * Find a category by ID
   */
  async findOne(id: string): Promise<Category & { child_ids: string[] }> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        children: {
          where: { is_deleted: false },
          select: { id: true },
        },
      },
    });

    if (!category || category.is_deleted) {
      throw new NotFoundException('Category not found');
    }

    const { children, ...rest } = category;
    return {
      ...rest,
      child_ids: children.map((c) => c.id),
    };
  }

  /**
   * Get category by slug
   */
  async findBySlug(slug: string): Promise<Category> {
    const category = await this.prisma.category.findFirst({
      where: { slug, is_deleted: false },
    });

    if (!category) {
      throw new NotFoundException(`Category with slug "${slug}" not found`);
    }

    return category;
  }

  /**
   * Update a category
   */
  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const { child_ids, ...data } = dto;
    await this.findOne(id);

    if (dto.parent_id) {
      if (dto.parent_id === id) {
        throw new BadRequestException('A category cannot be its own parent');
      }

      const parent = await this.prisma.category.findUnique({
        where: { id: dto.parent_id },
      });
      if (!parent || parent.is_deleted) {
        throw new NotFoundException('Parent category not found');
      }

      // Check for circular dependency
      await this.checkCircular(id, dto.parent_id);
    }

    const category = await this.prisma.category.update({
      where: { id },
      data,
    });

    const currentCategory = await this.findOne(id);

    if (child_ids !== undefined) {
      // Check for circular dependency and sibling relationship for each new child
      for (const childId of child_ids) {
        if (childId === id) {
          throw new BadRequestException('A category cannot be its own child');
        }
        await this.checkCircular(childId, id);

        const child = await this.prisma.category.findUnique({
          where: { id: childId },
          select: { parent_id: true, name: true },
        });

        if (
          child?.parent_id === currentCategory.parent_id &&
          child.parent_id !== null
        ) {
          throw new BadRequestException(
            `Category "${child.name}" is a sibling and cannot be assigned as a child`,
          );
        }
      }

      // Set new children
      await this.prisma.category.updateMany({
        where: { id: { in: child_ids } },
        data: { parent_id: id },
      });

      // Unset old children that are not in the new list
      await this.prisma.category.updateMany({
        where: {
          parent_id: id,
          id: { notIn: child_ids },
        },
        data: { parent_id: null },
      });
    }

    return category;
  }

  /**
   * Delete a category (soft delete)
   */
  async remove(id: string): Promise<void> {
    const category = await this.findOne(id);

    // Check if category has products
    const productCount = await this.prisma.product.count({
      where: { category_id: id, is_deleted: false },
    });

    if (productCount > 0) {
      throw new BadRequestException(
        'Cannot delete category that contains products. Please move or delete products first.',
      );
    }

    // Check if category has subcategories
    const subCount = await this.prisma.category.count({
      where: { parent_id: id, is_deleted: false },
    });

    if (subCount > 0) {
      throw new BadRequestException(
        'Cannot delete category that has subcategories. Please delete or move subcategories first.',
      );
    }

    const timestamp = Date.now();
    await this.prisma.category.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        name: `${category.name}_deleted_${timestamp}`,
        slug: `${category.slug}-deleted-${timestamp}`,
      },
    });
  }

  /**
   * Reorder categories
   */
  async reorder(orders: { id: string; sort_order: number }[]): Promise<void> {
    await Promise.all(
      orders.map((item) =>
        this.prisma.category.update({
          where: { id: item.id },
          data: { sort_order: item.sort_order },
        }),
      ),
    );
  }

  /**
   * Private helper to build a tree from a flat list
   */
  private buildTree(
    categories: Category[],
    parentId: string | null = null,
  ): any[] {
    return categories
      .filter((cat) => cat.parent_id === parentId)
      .map((cat) => ({
        ...cat,
        children: this.buildTree(categories, cat.id),
      }));
  }

  /**
   * Private helper to check for circular dependency
   */
  private async checkCircular(
    categoryId: string,
    parentId: string,
  ): Promise<void> {
    let currentParentId = parentId;

    while (currentParentId) {
      if (currentParentId === categoryId) {
        throw new BadRequestException(
          'Circular parent-child relationship detected',
        );
      }

      const parent = await this.prisma.category.findUnique({
        where: { id: currentParentId },
        select: { parent_id: true },
      });

      if (!parent || !parent.parent_id) break;
      currentParentId = parent.parent_id;
    }
  }

  /**
   * Check if category name exists
   */
  async checkNameExists(name: string, excludeId?: string): Promise<boolean> {
    const existing = await this.prisma.category.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
        is_deleted: false,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });

    return !!existing;
  }
}
