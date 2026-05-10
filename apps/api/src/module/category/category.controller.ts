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
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import {
  FilterParse,
  type FilterParseResult,
} from 'common/decorators/filter-parse.decorator';
import { Public } from 'common/decorators/public.decorator';
import { Roles } from 'common/decorators/roles.decorator';
import { PaginatedResponse } from 'common/response/success/success';
import { z } from 'zod';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('Categories')
@Controller('categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  @Roles([user_role.ADMIN])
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
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Update a category' })
  update(
    @Param('id') id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ) {
    return this.categoryService.update(id, updateCategoryDto);
  }

  @Delete(':id')
  @Roles([user_role.ADMIN])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a category (soft delete)' })
  remove(@Param('id') id: string) {
    return this.categoryService.remove(id);
  }

  @Post('reorder')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reorder categories' })
  reorder(@Body() orders: { id: string; sort_order: number }[]) {
    return this.categoryService.reorder(orders);
  }
}
