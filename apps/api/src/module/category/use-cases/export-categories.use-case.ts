import { Injectable } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import {
  CATEGORY_COLUMNS,
  CategoryExportRow,
} from 'common/excel-template/types';
import dayjs from 'dayjs';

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

    const categories = await this.prisma.category.findMany({
      where,
      orderBy: [{ sort_order: 'asc' }, { created_at: 'desc' }],
      take: 10_000,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        sort_order: true,
        is_active: true,
        created_at: true,
        parent: { select: { name: true } },
        _count: { select: { products: true, children: true } },
      },
    });

    const fileName = `category_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`;

    const buffer = await this.excelTemplateService.buildWorkbook(
      categories as CategoryExportRow[],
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
}
