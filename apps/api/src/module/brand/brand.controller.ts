import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { brand_status } from '@prisma/client';
import { Permission } from 'app/common/authorization/permission.constants';
import { Public } from 'app/common/decorators/public.decorator';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import type { FilterParseResult } from 'common/decorators/filter-parse.decorator';
import { FilterParse } from 'common/decorators/filter-parse.decorator';
import { PaginatedResponse } from 'common/response/success/success';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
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
  constructor(
    private readonly brandService: BrandService,
    private readonly excelTemplateService: ExcelTemplateService,
  ) {}

  @RequirePermissions(Permission.BRAND_CREATE)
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

  @Get('export')
  @RequirePermissions(Permission.BRAND_EXPORT)
  @ApiOperation({ summary: 'Export brands list to Excel (.xlsx)' })
  @ApiQuery({ name: 'status', required: false, enum: brand_status })
  @ApiQuery({ name: 'q', required: false, type: String })
  async exportExcel(
    @Res() res: Response,
    @Query('status') status?: brand_status,
    @Query('q') q?: string,
  ) {
    const { buffer, fileName } = await this.brandService.exportExcel({
      status,
      q,
    });
    this.excelTemplateService.setExcelResponseHeaders(res, fileName);
    res.end(buffer);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get brand by ID' })
  findOne(@Param('id') id: string) {
    return this.brandService.findOne(id);
  }

  @RequirePermissions(Permission.BRAND_UPDATE)
  @Patch(':id')
  @ApiOperation({ summary: 'Update brand' })
  update(@Param('id') id: string, @Body() dto: UpdateBrandDto) {
    return this.brandService.update(id, dto);
  }

  @RequirePermissions(Permission.BRAND_DELETE)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete brand' })
  remove(@Param('id') id: string) {
    return this.brandService.remove(id);
  }
}
