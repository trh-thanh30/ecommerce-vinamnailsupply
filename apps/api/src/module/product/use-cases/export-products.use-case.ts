import { Injectable } from '@nestjs/common';
import { product_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CategoryRepository } from 'app/module/category/repositories/category.repository';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import { ExcelColumn } from 'common/excel-template/interfaces/excel-column.interface';
import {
  AVAILABLE_COLUMNS,
  DEFAULT_EXPORT_FIELDS,
  ProductExportRow,
} from 'common/excel-template/types';
import dayjs from 'dayjs';

@Injectable()
export class ExportProductsUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoryRepository: CategoryRepository,
    private readonly excelTemplateService: ExcelTemplateService,
  ) {}

  async execute(filters?: {
    status?: product_status;
    category_id?: string;
    brand_id?: string;
    q?: string;
    fields?: string[];
  }): Promise<{ buffer: Buffer; fileName: string }> {
    const where: Record<string, unknown> = {
      is_deleted: false,
    };

    if (filters?.status) where.status = filters.status;
    if (filters?.category_id) where.category_id = filters.category_id;
    if (filters?.brand_id) where.brand_id = filters.brand_id;
    if (filters?.q) {
      where.OR = [
        { name: { contains: filters.q, mode: 'insensitive' } },
        { sku: { contains: filters.q, mode: 'insensitive' } },
      ];
    }

    // Determine fields to export (exclude id)
    const exportFields =
      filters?.fields && filters.fields.length > 0
        ? filters.fields.filter((f) => f !== 'id')
        : DEFAULT_EXPORT_FIELDS;
    const shouldExportCategoryPath = exportFields.includes('category_path');

    // Dynamically build Prisma select object
    const select: Record<string, any> = {};
    exportFields.forEach((field) => {
      if (field === 'tags') {
        select.tags = {
          select: {
            name: true,
          },
        };
      } else if (
        field === 'tax_category_name' ||
        field === 'tax_category_code' ||
        field === 'tax_category_rate'
      ) {
        select.tax_category = {
          select: {
            name: true,
            code: true,
            rate: true,
          },
        };
      } else if (
        field === 'warehouse_loc' ||
        field === 'inventory_min_quantity' ||
        field === 'inventory_is_tracking'
      ) {
        select.inventory = {
          select: {
            warehouse_loc: true,
            min_quantity: true,
            is_tracking: true,
          },
        };
      } else if (field === 'variants_count' || field === 'variants_list') {
        select.variants = {
          select: {
            name: true,
            sku: true,
            is_active: true,
          },
        };
      } else if (field === 'category_slug') {
        select.category = {
          select: {
            slug: true,
          },
        };
      } else if (field === 'brand_slug') {
        select.brand = {
          select: {
            slug: true,
          },
        };
      } else if (field === 'category_path') {
        select.category_id = true;
      } else if (field === 'main_image' || field === 'gallery_images') {
        select.images = true;
      } else if (AVAILABLE_COLUMNS[field]) {
        select[field] = true;
      }
    });

    // Ensure we always have name for formatting/index fallback if needed
    select.name = true;

    const products = await this.prisma.product.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take: 10_000,
      select,
    });
    const exportRows = shouldExportCategoryPath
      ? await this.withCategoryPaths(products)
      : products;

    const fileName = `product_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`;

    // Always put index column first
    const indexColumn: ExcelColumn<any> = {
      header: 'index',
      key: '__index__',
      width: 8,
      alignment: {
        horizontal: 'center',
        vertical: 'middle',
      },
      valueFormatter: (_, index) => index + 1,
    };

    // Filter available columns to matching ones requested
    const selectedColumns = exportFields
      .map((key) => AVAILABLE_COLUMNS[key])
      .filter(Boolean);

    const columns = [indexColumn, ...selectedColumns];

    const buffer = await this.excelTemplateService.buildWorkbook(
      exportRows as unknown as ProductExportRow[],
      columns,
      {
        sheetName: 'Products',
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

  private async withCategoryPaths<T extends { category_id?: string | null }>(
    products: T[],
  ) {
    if (!products.length) return products;

    const categoryPathMap = await this.categoryRepository.getCategoryPathMap();

    return products.map((product) => ({
      ...product,
      category_path: product.category_id
        ? categoryPathMap.get(product.category_id)
        : undefined,
    }));
  }
}
