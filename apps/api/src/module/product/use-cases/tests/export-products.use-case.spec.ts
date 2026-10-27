import { Test, TestingModule } from '@nestjs/testing';
import { product_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CategoryRepository } from 'app/module/category/repositories/category.repository';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import { AVAILABLE_COLUMNS } from 'common/excel-template/types';
import { ExportProductsUseCase } from '../export-products.use-case';

describe('ExportProductsUseCase', () => {
  let useCase: ExportProductsUseCase;

  const mockProducts = [
    {
      id: 'prod-1',
      name: 'Product 1',
      category_id: 'cat-child',
      sku: 'PROD-1',
      barcode: '123456789',
      images: [
        'http://localhost:3000/cdn/products/main.jpg',
        'http://localhost:3000/cdn/products/gallery-a.jpg',
        'http://localhost:3000/cdn/products/gallery-b.jpg',
      ],
      base_price: 100000,
      sale_price: 90000,
      quantity: 50,
      status: product_status.ACTIVE,
      created_at: new Date('2026-01-01T00:00:00.000Z'),
      updated_at: new Date('2026-01-01T00:00:00.000Z'),
      tags: [{ name: 'tag-1' }],
      category: { slug: 'cat-1' },
      brand: { slug: 'brand-1' },
    },
  ];

  const productFindManyMock = jest.fn().mockResolvedValue(mockProducts);
  const buildWorkbookMock = jest
    .fn()
    .mockResolvedValue(Buffer.from('mock-excel-buffer'));

  const mockPrisma = {
    product: {
      findMany: productFindManyMock,
    },
  };

  const mockCategoryRepository = {
    getCategoryPathMap: jest
      .fn()
      .mockResolvedValue(
        new Map([['cat-child', 'Root Category > Child Category']]),
      ),
  };

  const mockExcelService = {
    buildWorkbook: buildWorkbookMock,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportProductsUseCase,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: CategoryRepository, useValue: mockCategoryRepository },
        { provide: ExcelTemplateService, useValue: mockExcelService },
      ],
    }).compile();

    useCase = module.get<ExportProductsUseCase>(ExportProductsUseCase);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(useCase).toBeDefined();
  });

  it('should export products successfully with default fields', async () => {
    const result = await useCase.execute({
      status: product_status.ACTIVE,
      category_id: 'cat-id',
      brand_id: 'brand-id',
      q: 'phone',
    });

    expect(productFindManyMock).toHaveBeenCalledWith({
      where: {
        is_deleted: false,
        status: product_status.ACTIVE,
        category_id: 'cat-id',
        brand_id: 'brand-id',
        OR: [
          { name: { contains: 'phone', mode: 'insensitive' } },
          { sku: { contains: 'phone', mode: 'insensitive' } },
        ],
      },
      orderBy: { created_at: 'desc' },
      take: 10000,
      select: {
        name: true,
        sku: true,
        category_id: true,
        brand_name: true,
        base_price: true,
        quantity: true,
        status: true,
        created_at: true,
      },
    });

    expect(buildWorkbookMock).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          ...mockProducts[0],
          category_path: 'Root Category > Child Category',
        }),
      ],
      expect.arrayContaining([
        expect.objectContaining({ header: 'index' }),
        AVAILABLE_COLUMNS.name,
        AVAILABLE_COLUMNS.sku,
        AVAILABLE_COLUMNS.category_path,
        AVAILABLE_COLUMNS.base_price,
        AVAILABLE_COLUMNS.quantity,
        AVAILABLE_COLUMNS.status,
        AVAILABLE_COLUMNS.created_at,
      ]),
      expect.objectContaining({
        sheetName: 'Products',
        freezeHeader: true,
        autoFilter: true,
      }),
    );

    expect(result).toBeDefined();
    expect(result.buffer.toString()).toBe('mock-excel-buffer');
    expect(result.fileName).toMatch(
      /^product_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.xlsx$/,
    );
  });

  it('should dynamically include requested relation fields in Prisma query and columns config', async () => {
    await useCase.execute({
      fields: [
        'name',
        'tags',
        'category_slug',
        'brand_slug',
        'warehouse_loc',
        'variants_count',
      ],
    });

    expect(productFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        select: {
          name: true,
          tags: { select: { name: true } },
          category: { select: { slug: true } },
          brand: { select: { slug: true } },
          inventory: {
            select: {
              warehouse_loc: true,
              min_quantity: true,
              is_tracking: true,
            },
          },
          variants: {
            select: {
              name: true,
              sku: true,
              is_active: true,
            },
          },
        },
      }),
    );
  });

  it('should export product image URL columns when requested', async () => {
    await useCase.execute({
      fields: ['name', 'main_image', 'gallery_images'],
    });

    expect(productFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        select: {
          name: true,
          images: true,
        },
      }),
    );
    expect(buildWorkbookMock).toHaveBeenCalledWith(
      expect.any(Array),
      expect.arrayContaining([
        AVAILABLE_COLUMNS.main_image,
        AVAILABLE_COLUMNS.gallery_images,
      ]),
      expect.any(Object),
    );
    expect(
      AVAILABLE_COLUMNS.main_image.valueFormatter?.(mockProducts[0] as any, 0),
    ).toBe('http://localhost:3000/cdn/products/main.jpg');
    expect(
      AVAILABLE_COLUMNS.gallery_images.valueFormatter?.(
        mockProducts[0] as any,
        0,
      ),
    ).toBe(
      'http://localhost:3000/cdn/products/gallery-a.jpg | http://localhost:3000/cdn/products/gallery-b.jpg',
    );
  });
});
