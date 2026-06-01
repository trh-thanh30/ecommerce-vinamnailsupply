import { Injectable } from '@nestjs/common';
import { brand_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import { BRAND_COLUMNS, BrandExportRow } from 'common/excel-template/types';
import dayjs from 'dayjs';

@Injectable()
export class ExportBrandsUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly excelTemplateService: ExcelTemplateService,
  ) {}

  async execute(filters?: {
    status?: brand_status;
    q?: string;
  }): Promise<{ buffer: Buffer; fileName: string }> {
    const where: Record<string, unknown> = {};

    if (filters?.status) where.status = filters.status;
    if (filters?.q) {
      where.OR = [
        { name: { contains: filters.q, mode: 'insensitive' } },
        { description: { contains: filters.q, mode: 'insensitive' } },
      ];
    }

    const brands = await this.prisma.brand.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take: 10_000,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo_url: true,
        status: true,
        created_at: true,
        _count: { select: { products: true } },
      },
    });

    const fileName = `brand_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`;

    const buffer = await this.excelTemplateService.buildWorkbook(
      brands as BrandExportRow[],
      BRAND_COLUMNS,
      {
        sheetName: 'Brands',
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
