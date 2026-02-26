import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Category } from '@prisma/client';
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
    const slug = dto.slug || toSlug(dto.name);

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

    return this.prisma.category.create({
      data: {
        ...dto,
        slug,
      },
    });
  }

  /**
   * List categories with standardized filtering and pagination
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
      this.prisma.category.findMany({
        where: finalWhere,
        skip,
        take,
        orderBy,
      }),
      this.prisma.category.count({ where: finalWhere }),
    ]);

    return { data, total };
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
  async findOne(id: string): Promise<Category> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category || category.is_deleted) {
      throw new NotFoundException('Category not found');
    }

    return category;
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
    const category = await this.findOne(id);

    if (dto.slug && dto.slug !== category.slug) {
      const existing = await this.prisma.category.findFirst({
        where: { slug: dto.slug, is_deleted: false, id: { not: id } },
      });
      if (existing) {
        throw new ConflictException(
          `Category with slug "${dto.slug}" already exists`,
        );
      }
    }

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

    return this.prisma.category.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * Delete a category (soft delete)
   */
  async remove(id: string): Promise<void> {
    await this.findOne(id);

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

    await this.prisma.category.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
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
