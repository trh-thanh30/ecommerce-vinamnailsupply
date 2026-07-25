import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { asset_type, Brand, brand_status, Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AssetsService } from 'app/module/assets/assets.service';
import { toSlug } from 'common/helpers/string.util';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { ExportBrandsUseCase } from './use-cases/export-brands.use-case';

@Injectable()
export class BrandService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exportBrandsUseCase: ExportBrandsUseCase,
    private readonly assetsService: AssetsService,
  ) {}

  async create(dto: CreateBrandDto): Promise<Brand> {
    const slug = dto.slug || toSlug(dto.name);

    // Check uniqueness
    const existing = await this.prisma.brand.findFirst({
      where: {
        OR: [{ name: dto.name }, { slug }],
      },
    });

    if (existing) {
      throw new ConflictException('Brand name or slug already exists');
    }

    return this.prisma.brand.create({
      data: {
        ...dto,
        slug,
      },
    });
  }

  async findAll(query: Prisma.BrandFindManyArgs) {
    const { where, skip, take, orderBy } = query;
    const [data, total] = await Promise.all([
      this.prisma.brand.findMany({
        where: where || {},
        skip: skip || 0,
        take: take || 10,
        orderBy: orderBy || { created_at: 'desc' },
      }),
      this.prisma.brand.count({ where: where || {} }),
    ]);

    return {
      data,
      pagination: {
        total,
        page: skip ? Math.floor(skip / (take || 10)) + 1 : 1,
        limit: take || 10,
        totalPages: take ? Math.ceil(total / take) : 1,
      },
    };
  }

  async findOne(id: string): Promise<Brand> {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
    });

    if (!brand) {
      throw new NotFoundException(`Brand with ID "${id}" not found`);
    }

    return brand;
  }

  async findBySlug(slug: string): Promise<Brand> {
    const brand = await this.prisma.brand.findUnique({
      where: { slug },
    });

    if (!brand) {
      throw new NotFoundException(`Brand with slug "${slug}" not found`);
    }

    return brand;
  }

  async update(id: string, dto: UpdateBrandDto): Promise<Brand> {
    const brand = await this.findOne(id);

    if (dto.name || dto.slug) {
      const slug = dto.slug || (dto.name ? toSlug(dto.name) : brand.slug);
      const existing = await this.prisma.brand.findFirst({
        where: {
          id: { not: id },
          OR: [{ name: dto.name }, { slug }],
        },
      });

      if (existing) {
        throw new ConflictException('Brand name or slug already exists');
      }

      return this.prisma.brand.update({
        where: { id },
        data: {
          ...dto,
          slug,
        },
      });
    }

    return this.prisma.brand.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string): Promise<void> {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException(`Brand with ID "${id}" not found`);
    }

    if (brand._count.products > 0) {
      throw new ConflictException(
        'Cannot delete brand that has associated products',
      );
    }

    await this.prisma.brand.delete({
      where: { id },
    });

    if (brand.logo_url) {
      await this.assetsService.deleteAssetByUrl(brand.logo_url, {
        types: [asset_type.IMAGE, asset_type.THUMBNAIL],
      });
    }
  }

  async getStats() {
    const [total, active, inactive] = await Promise.all([
      this.prisma.brand.count(),
      this.prisma.brand.count({ where: { status: brand_status.ACTIVE } }),
      this.prisma.brand.count({ where: { status: brand_status.INACTIVE } }),
    ]);

    return {
      total,
      active,
      inactive,
    };
  }

  exportExcel(filters?: {
    status?: brand_status;
    q?: string;
  }): Promise<{ buffer: Buffer; fileName: string }> {
    return this.exportBrandsUseCase.execute(filters);
  }
}
