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
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { product_status, type User, user_role } from '@prisma/client';
import {
  FilterParse,
  type FilterParseResult,
} from 'common/decorators/filter-parse.decorator';
import { OptionalAuth } from 'common/decorators/option-auth.decorator';
import { Public } from 'common/decorators/public.decorator';
import { Roles } from 'common/decorators/roles.decorator';
import { User as CurrentUser } from 'common/decorators/user.decorator';
import { PaginatedResponse } from 'common/response/success/success';
import { z } from 'zod';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductStatsDto } from './dto/product-stats.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductService } from './product.service';

@ApiTags('Products')
@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @Roles([user_role.ADMIN])
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'images', maxCount: 10 }]))
  @ApiOperation({ summary: 'Create a new product with images' })
  @ApiResponse({ status: 201, description: 'Product created successfully' })
  create(
    @Body() createProductDto: CreateProductDto,
    @CurrentUser() user: User,
    @UploadedFiles()
    files: {
      images?: Express.Multer.File[];
    },
  ) {
    return this.productService.create(createProductDto, user, files);
  }

  @Get()
  @OptionalAuth()
  @ApiOperation({ summary: 'List products with filters and pagination' })
  async findAll(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'name', 'base_price', 'view_count'],
      searchBy: ['name', 'description', 'sku', 'category_name', 'brand_name'],
      searchKey: 'q',
      rangeFields: ['base_price'],
      schema: z.object({
        q: z.string().optional(),
        sku: z.string().optional(),
        barcode: z.string().optional(),
        status: z.nativeEnum(product_status).optional(),
        category_id: z.string().optional(),
        category_name: z.string().optional(),
        brand_id: z.string().optional(),
        brand_name: z.string().optional(),
        min_base_price: z
          .preprocess((val) => Number(val), z.number())
          .optional(),
        max_base_price: z
          .preprocess((val) => Number(val), z.number())
          .optional(),
        is_featured: z
          .preprocess((val) => val === 'true', z.boolean())
          .optional(),
      }),
    })
    query: FilterParseResult<any>,
    @CurrentUser() user?: User,
  ) {
    const { data, pagination } = await this.productService.findAll(
      query.prismaQuery,
      user,
    );
    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Products retrieved successfully',
    );
  }

  @Get('stats/global')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Get global product statistics' })
  async getGlobalStats() {
    return this.productService.getGlobalStats();
  }

  @Get(':id')
  @OptionalAuth()
  @ApiOperation({ summary: 'Get product by ID' })
  async findOne(@Param('id') id: string, @CurrentUser() user?: User) {
    const product = await this.productService.findOne(id, user);
    await this.productService.incrementViewCount(id);
    return product;
  }

  @Get(':id/stats')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Get product statistics' })
  @ApiResponse({ status: 200, type: ProductStatsDto })
  findStats(@Param('id') id: string) {
    return this.productService.getProductStats(id);
  }

  @Get('slug/:slug')
  @OptionalAuth()
  @ApiOperation({ summary: 'Get product by slug' })
  async findBySlug(@Param('slug') slug: string, @CurrentUser() user?: User) {
    const product = await this.productService.findBySlug(slug, user);
    await this.productService.incrementViewCount(product.id);
    return product;
  }

  @Patch(':id')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'images', maxCount: 10 }]))
  @ApiOperation({ summary: 'Update a product' })
  update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
    @CurrentUser() user: User,
    @UploadedFiles()
    files: {
      images?: Express.Multer.File[];
    },
  ) {
    return this.productService.update(id, updateProductDto, user, files);
  }

  @Delete(':id')
  @Roles([user_role.ADMIN])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a product (soft delete)' })
  remove(@Param('id') id: string) {
    return this.productService.remove(id);
  }

  @Get('views/popular')
  @Public()
  @ApiOperation({ summary: 'Get popular products and categories' })
  getProductsPopular() {
    return this.productService.getProductsPopular();
  }
}
