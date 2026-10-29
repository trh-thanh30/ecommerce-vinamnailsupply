import { Test, TestingModule } from '@nestjs/testing';
import { brand_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import { BRAND_COLUMNS } from 'common/excel-template/types';
import { ExportBrandsUseCase } from '../export-brands.use-case';

describe('ExportBrandsUseCase', () => {
  let useCase: ExportBrandsUseCase;

  const mockBrands = [
    {
      id: 'brand-1',
      name: 'Brand 1',
      slug: 'brand-1',
      description: 'Description 1',
      logo_url: 'http://logo1.com',
      status: brand_status.ACTIVE,
      created_at: new Date('2026-01-01T00:00:00.000Z'),
      _count: { products: 15 },
    },
    {
      id: 'brand-2',
      name: 'Brand 2',
      slug: 'brand-2',
      description: 'Description 2',
      logo_url: null,
      status: brand_status.INACTIVE,
      created_at: new Date('2026-01-02T00:00:00.000Z'),
      _count: { products: 0 },
    },
  ];

  const brandFindManyMock = jest.fn().mockResolvedValue(mockBrands);
  const buildWorkbookMock = jest
    .fn()
    .mockResolvedValue(Buffer.from('mock-excel-buffer'));

  const mockPrisma = {
    brand: {
      findMany: brandFindManyMock,
    },
  };

  const mockExcelService = {
    buildWorkbook: buildWorkbookMock,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ExportBrandsUseCase,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: ExcelTemplateService, useValue: mockExcelService },
      ],
    }).compile();

    useCase = module.get<ExportBrandsUseCase>(ExportBrandsUseCase);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(useCase).toBeDefined();
  });

  it('should export brands successfully with filters, correct Prisma query, and Excel formatting', async () => {
    const result = await useCase.execute({
      status: brand_status.ACTIVE,
      q: 'premium',
    });

    expect(brandFindManyMock).toHaveBeenCalledWith({
      where: {
        status: brand_status.ACTIVE,
        OR: [
          { name: { contains: 'premium', mode: 'insensitive' } },
          { description: { contains: 'premium', mode: 'insensitive' } },
        ],
      },
      orderBy: { created_at: 'desc' },
      take: 10000,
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

    expect(buildWorkbookMock).toHaveBeenCalledWith(
      mockBrands,
      BRAND_COLUMNS,
      expect.objectContaining({
        sheetName: 'Brands',
        freezeHeader: true,
        autoFilter: true,
        enableStriped: true,
      }),
    );

    expect(result).toBeDefined();
    expect(result.buffer).toBeInstanceOf(Buffer);
    expect(result.buffer.toString()).toBe('mock-excel-buffer');
    expect(result.fileName).toMatch(
      /^brand_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.xlsx$/,
    );
  });
});
