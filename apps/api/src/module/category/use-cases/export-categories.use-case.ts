import { Injectable } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import {
  CATEGORY_COLUMNS,
  CategoryExportRow,
} from 'common/excel-template/types';
import dayjs from 'dayjs';

type CategoryPathNode = {
  id: string;
  name: string;
  parent_id: string | null;
};

@Injectable()
export class ExportCategoriesUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly excelTemplateService: ExcelTemplateService,
  ) {}

  async execute(filters?: {
    is_active?: boolean;
    parent_id?: string;
    q?: string;
  }): Promise<{ buffer: Buffer; fileName: string }> {
    const where: Record<string, unknown> = {
      is_deleted: false,
    };

    if (filters?.is_active !== undefined) where.is_active = filters.is_active;
    if (filters?.parent_id === 'root') {
      where.parent_id = null;
    } else if (filters?.parent_id) {
      where.parent_id = filters.parent_id;
    }
    if (filters?.q) {
      where.OR = [
        { name: { contains: filters.q, mode: 'insensitive' } },
        { slug: { contains: filters.q, mode: 'insensitive' } },
        { description: { contains: filters.q, mode: 'insensitive' } },
      ];
    }

    const [categories, categoryPathNodes] = await Promise.all([
      this.prisma.category.findMany({
        where,
        orderBy: [{ sort_order: 'asc' }, { created_at: 'desc' }],
        take: 10_000,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          image_url: true,
          sort_order: true,
          is_active: true,
          created_at: true,
          parent: { select: { name: true } },
          _count: { select: { products: true, children: true } },
        },
      }),
      this.prisma.category.findMany({
        where: { is_deleted: false },
        select: {
          id: true,
          name: true,
          parent_id: true,
        },
      }),
    ]);

    const categoryTreeMap = this.buildCategoryTreeMap(categoryPathNodes);
    const rows: CategoryExportRow[] = categories.map((category) => ({
      ...category,
      category_tree: categoryTreeMap.get(category.id) ?? category.name,
    }));

    const fileName = `category_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`;

    const buffer = await this.excelTemplateService.buildWorkbook(
      rows,
      CATEGORY_COLUMNS,
      {
        sheetName: 'Categories',
        fileName,
        freezeHeader: true,
        autoFilter: true,
        enableStriped: true,
        headerRowHeight: 32,
        dataRowHeight: 22,
        creator: 'Ecommerce Admin',
      },
    );

    return { buffer, fileName };
  }

  private buildCategoryTreeMap(categories: CategoryPathNode[]) {
    const categoryMap = new Map(
      categories.map((category) => [category.id, category]),
    );

    return new Map(
      categories.map((category) => [
        category.id,
        this.categoryTree(category.id, categoryMap),
      ]),
    );
  }

  private categoryTree(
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
