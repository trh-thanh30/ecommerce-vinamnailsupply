import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { brand_status, user_role } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import type { FilterParseResult } from 'common/decorators/filter-parse.decorator';
import { FilterParse } from 'common/decorators/filter-parse.decorator';
import { PaginatedResponse } from 'common/response/success/success';
import { z } from 'zod';
import { BrandService } from './brand.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

@ApiTags('Brand')
@Controller({
  path: 'brand',
  version: '1',
})
export class BrandController {
  constructor(private readonly brandService: BrandService) {}

  @Roles([user_role.ADMIN])
  @Post()
  @ApiOperation({ summary: 'Create new brand' })
  create(@Body() dto: CreateBrandDto) {
    return this.brandService.create(dto);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get list of brands' })
  async findAll(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'name'],
      searchBy: ['name'],
      searchKey: 'q',
      schema: z.object({
        q: z.string().optional(),
        createdAt: z
          .object({
            gte: z.string().optional(),
            lte: z.string().optional(),
          })
          .optional(),
        status: z.enum(brand_status).optional(),
        name: z.string().optional(),
      }),
    })
    query: FilterParseResult<any>, // Falling back to any for the result type if z.infer is causing issues with the decorator metadata
  ) {
    const { data, pagination } = await this.brandService.findAll(
      query.prismaQuery,
    );
    return PaginatedResponse.from(
      data,
      query.page || 1,
      query.limit || 10,
      pagination.total,
      'Brands retrieved successfully',
    );
  }
  @Public()
  @Get('stats')
  @ApiOperation({ summary: 'Get brand statistics' })
  getStats() {
    return this.brandService.getStats();
  }

  @Public()
  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get brand by slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.brandService.findBySlug(slug);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get brand by ID' })
  findOne(@Param('id') id: string) {
    return this.brandService.findOne(id);
  }

  @Roles([user_role.ADMIN])
  @Patch(':id')
  @ApiOperation({ summary: 'Update brand' })
  update(@Param('id') id: string, @Body() dto: UpdateBrandDto) {
    return this.brandService.update(id, dto);
  }

  @Roles([user_role.ADMIN])
  @Delete(':id')
  @ApiOperation({ summary: 'Delete brand' })
  remove(@Param('id') id: string) {
    return this.brandService.remove(id);
  }
}
