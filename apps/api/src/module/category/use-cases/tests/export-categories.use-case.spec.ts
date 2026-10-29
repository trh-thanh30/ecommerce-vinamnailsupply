import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import { ExportCategoriesUseCase } from '../export-categories.use-case';
import { CATEGORY_COLUMNS } from 'common/excel-template/types';

describe('ExportCategoriesUseCase', () => {
  let useCase: ExportCategoriesUseCase;

  const mockCategories = [
    {
      id: 'cat-1',
      name: 'Category 1',
      slug: 'category-1',
      description: 'Description 1',
      image_url: 'https://example.com/category-1.jpg',
      parent_id: null,
      sort_order: 1,
      is_active: true,
      created_at: new Date('2026-01-01T00:00:00.000Z'),
      parent: null,
      _count: { products: 5, children: 2 },
    },
    {
      id: 'cat-2',
      name: 'Category 2',
      slug: 'category-2',
      description: 'Description 2',
      image_url: null,
      parent_id: 'cat-1',
      sort_order: 2,
      is_active: false,
      created_at: new Date('2026-01-02T00:00:00.000Z'),
      parent: { name: 'Category 1' },
      _count: { products: 10, children: 0 },
    },
  ];

  const categoryFindManyMock = jest.fn().mockResolvedValue(mockCategories);
  const buildWorkbookMock = jest
    .fn()
    .mockResolvedValue(Buffer.from('mock-excel-buffer'));

  const mockPrisma = {
    category: {
      findMany: categoryFindManyMock,
    },
  };

  const mockExcelService = {
    buildWorkbook: buildWorkbookMock,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportCategoriesUseCase,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ExcelTemplateService, useValue: mockExcelService },
      ],
    }).compile();

    useCase = module.get<ExportCategoriesUseCase>(ExportCategoriesUseCase);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(useCase).toBeDefined();
  });

  it('should export categories successfully with correct Prisma query and Excel formatting', async () => {
    const result = await useCase.execute({
      is_active: true,
      q: 'electronics',
    });

    expect(categoryFindManyMock).toHaveBeenNthCalledWith(1, {
      where: {
        is_deleted: false,
        is_active: true,
        OR: [
          { name: { contains: 'electronics', mode: 'insensitive' } },
          { slug: { contains: 'electronics', mode: 'insensitive' } },
          { description: { contains: 'electronics', mode: 'insensitive' } },
        ],
      },
      orderBy: [{ sort_order: 'asc' }, { created_at: 'desc' }],
      take: 10000,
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
    });
    expect(categoryFindManyMock).toHaveBeenNthCalledWith(2, {
      where: { is_deleted: false },
      select: {
        id: true,
        name: true,
        parent_id: true,
      },
    });

    expect(buildWorkbookMock).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          id: 'cat-1',
          category_tree: 'Category 1',
        }),
        expect.objectContaining({
          id: 'cat-2',
          category_tree: 'Category 1 > Category 2',
        }),
      ],
      CATEGORY_COLUMNS,
      expect.objectContaining({
        sheetName: 'Categories',
        freezeHeader: true,
        autoFilter: true,
        enableStriped: true,
      }),
    );

    expect(result).toBeDefined();
    expect(result.buffer).toBeInstanceOf(Buffer);
    expect(result.buffer.toString()).toBe('mock-excel-buffer');
    expect(result.fileName).toMatch(
      /^category_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.xlsx$/,
    );
  });

  it('should export with correct parent_id filter when root is specified', async () => {
    await useCase.execute({ parent_id: 'root' });

    expect(categoryFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          is_deleted: false,
          parent_id: null,
        },
      }),
    );
  });

  it('should export with correct parent_id filter when specific id is specified', async () => {
    await useCase.execute({ parent_id: 'parent-123' });

    expect(categoryFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          is_deleted: false,
          parent_id: 'parent-123',
        },
      }),
    );
  });
});
