import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { toSlug } from 'common/helpers/string.util';
import { CategoryImportDraftItem } from '../types';

@Injectable()
export class CategoryImportCatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findExistingCategories() {
    return this.prisma.category.findMany({
      where: { is_deleted: false },
      select: { id: true, name: true, slug: true },
    });
  }

  async findExistingCategory(item: CategoryImportDraftItem) {
    const slug = item.category.slug?.trim() || toSlug(item.category.name);
    return this.prisma.category.findFirst({
      where: {
        is_deleted: false,
        OR: [
          { slug },
          { name: { equals: item.category.name.trim(), mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    });
  }

  async findCategoryByPath(path: string) {
    const parts = this.pathParts(path);
    let parentId: string | null = null;
    let current: { id: string } | null = null;

    for (let i = 0; i < parts.length; i++) {
      const name = parts[i];
      const whereClause: Prisma.CategoryWhereInput = {
        name: { equals: name, mode: 'insensitive' },
        is_deleted: false,
      };
      if (i > 0) {
        whereClause.parent_id = parentId;
      }

      current = await this.prisma.category.findFirst({
        where: whereClause,
        select: { id: true },
      });
      if (!current) return null;
      parentId = current.id;
    }

    return current;
  }

  async ensureParentPath(path: string) {
    const parts = this.pathParts(path);
    let parentId: string | null = null;

    for (let i = 0; i < parts.length; i++) {
      const name = parts[i];
      const whereClause: Prisma.CategoryWhereInput = {
        name: { equals: name, mode: 'insensitive' },
        is_deleted: false,
      };
      if (i > 0) {
        whereClause.parent_id = parentId;
      }

      const existing = await this.prisma.category.findFirst({
        where: whereClause,
        select: { id: true },
      });
      if (existing) {
        parentId = existing.id;
        continue;
      }

      const created = await this.prisma.category.create({
        data: {
          name,
          slug: await this.uniqueSlug(toSlug(name)),
          parent_id: parentId,
          is_active: true,
          sort_order: 0,
        },
        select: { id: true },
      });
      parentId = created.id;
    }

    return parentId;
  }

  async createCategory(data: Prisma.CategoryUncheckedCreateInput) {
    return this.prisma.category.create({ data });
  }

  async updateCategory(id: string, data: Prisma.CategoryUncheckedUpdateInput) {
    return this.prisma.category.update({
      where: { id },
      data,
    });
  }

  pathDepth(item: CategoryImportDraftItem) {
    return this.pathParts(item.category.parent_path ?? '').length;
  }

  private pathParts(value: string) {
    return value
      .split(/\s*(?:>|\/|\||,|;)\s*/g)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  private async uniqueSlug(baseSlug: string) {
    const base = baseSlug || 'category';
    let slug = base;
    let index = 2;

    while (
      await this.prisma.category.findFirst({
        where: { slug, is_deleted: false },
        select: { id: true },
      })
    ) {
      slug = `${base}-${index}`;
      index += 1;
    }

    return slug;
  }
}
