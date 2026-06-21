import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Permission } from 'app/common/authorization/permission.constants';
import {
  FilterParse,
  type FilterParseResult,
} from 'common/decorators/filter-parse.decorator';
import { Public } from 'common/decorators/public.decorator';
import { RequirePermissions } from 'common/decorators/permissions.decorator';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import { PaginatedResponse } from 'common/response/success/success';
import type { Response } from 'express';
import { z } from 'zod';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('Categories')
@Controller('categories')
export class CategoryController {
  constructor(
    private readonly categoryService: CategoryService,
    private readonly excelTemplateService: ExcelTemplateService,
  ) {}

  @Post()
  @RequirePermissions(Permission.CATEGORY_CREATE)
  @ApiOperation({ summary: 'Create a new category' })
  @ApiResponse({ status: 201, description: 'Category created successfully' })
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoryService.create(createCategoryDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all categories (flat list with pagination)' })
  async findAll(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'children_count',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'name'],
      relationCountSorts: { children_count: 'children' },
      searchBy: ['name', 'description', 'slug'],
      searchKey: 'q',
      schema: z.object({
        q: z.string().optional(),
        createdAt: z
          .object({
            gte: z.string().optional(),
            lte: z.string().optional(),
          })
          .optional(),
      }),
    })
    query: FilterParseResult<any>,
    @Query('parent_id') parentId?: string,
  ) {
    // Merge parent_id into Prisma where clause when provided
    if (parentId) {
      query.prismaQuery.where = {
        ...query.prismaQuery.where,
        parent_id: parentId,
      };
    }

    const { data, pagination } = await this.categoryService.findAll(
      query.prismaQuery,
    );
    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Categories retrieved successfully',
    );
  }

  @Get('tree')
  @Public()
  @ApiOperation({ summary: 'Get categories in hierarchical tree structure' })
  getTree() {
    return this.categoryService.getTree();
  }

  @Get('stats')
  @Public()
  @ApiOperation({
    summary: 'Get category statistics (total, active, inactive)',
  })
  getStats() {
    return this.categoryService.getStats();
  }

  @Get('export')
  @RequirePermissions(Permission.CATEGORY_EXPORT)
  @ApiOperation({ summary: 'Export categories list to Excel (.xlsx)' })
  @ApiQuery({ name: 'is_active', required: false, type: Boolean })
  @ApiQuery({
    name: 'parent_id',
    required: false,
    type: String,
    description: 'Category ID or "root" for top-level only',
  })
  @ApiQuery({ name: 'q', required: false, type: String })
  async exportExcel(
    @Res() res: Response,
    @Query('is_active') isActive?: string,
    @Query('parent_id') parent_id?: string,
    @Query('q') q?: string,
  ) {
    const filters: Parameters<typeof this.categoryService.exportExcel>[0] = {};
    if (isActive !== undefined) filters.is_active = isActive === 'true';
    if (parent_id) filters.parent_id = parent_id;
    if (q) filters.q = q;

    const { buffer, fileName } =
      await this.categoryService.exportExcel(filters);
    this.excelTemplateService.setExcelResponseHeaders(res, fileName);
    res.end(buffer);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get category by ID' })
  findOne(@Param('id') id: string) {
    return this.categoryService.findOne(id);
  }

  @Get('slug/:slug')
  @Public()
  @ApiOperation({ summary: 'Get category by slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.categoryService.findBySlug(slug);
  }

  @Patch(':id')
  @RequirePermissions(Permission.CATEGORY_UPDATE)
  @ApiOperation({ summary: 'Update a category' })
  update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoryService.update(id, updateCategoryDto);
  }

  @Delete(':id')
  @RequirePermissions(Permission.CATEGORY_DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a category (soft delete)' })
  remove(@Param('id') id: string) {
    return this.categoryService.remove(id);
  }

  @Post('reorder')
  @RequirePermissions(Permission.CATEGORY_REORDER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reorder categories' })
  reorder(@Body() orders: { id: string; sort_order: number }[]) {
    return this.categoryService.reorder(orders);
  }
}
