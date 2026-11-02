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
  UnprocessableEntityException,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { MAX_PRODUCT_IMAGES } from '@repo/shared/core';
import {
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  customer_tier,
  product_status,
  user_role,
  type Customer,
  type User,
} from '@prisma/client';
import { CurrentCustomer } from 'common/decorators/customer.decorator';
import { GuestId } from 'common/decorators/guest.decorator';
import {
  FilterParse,
  type FilterParseResult,
} from 'common/decorators/filter-parse.decorator';
import { OptionalAuth } from 'common/decorators/option-auth.decorator';
import { Public } from 'common/decorators/public.decorator';
import { Roles } from 'common/decorators/roles.decorator';
import { User as CurrentUser } from 'common/decorators/user.decorator';
import {
  CursorPaginatedResponse,
  PaginatedResponse,
} from 'common/response/success/success';
import { BadRequestError } from 'common/response';
import { ExcelTemplateService } from 'common/excel-template/excel-template.service';
import { z } from 'zod';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductStatsDto } from './dto/product-stats.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductService } from './product.service';
import type {
  ProductFeedSortDirection,
  ProductFeedSortField,
} from './use-cases/product-feed-cursor';

type ProductRequestUser = Pick<User, 'role'> & {
  customer_tier?: customer_tier;
};

function resolveProductPricingUser(
  user?: User | null,
  customer?: Pick<Customer, 'customer_tier'> | null,
): ProductRequestUser | null {
  if (!user) return null;

  return {
    ...user,
    customer_tier:
      customer?.customer_tier ??
      (user as User & { customer_tier?: customer_tier }).customer_tier,
  };
}

function parseProductIds(value?: string | string[]): string[] {
  if (value === undefined) return [];

  const rawValues = Array.isArray(value) ? value : [value];
  const result = z
    .array(z.string().uuid())
    .max(60)
    .safeParse(rawValues.flatMap((entry) => entry.split(',')).filter(Boolean));

  if (!result.success) {
    throw new BadRequestError(
      'Product IDs must contain at most 60 valid UUIDs',
    );
  }

  return [...new Set(result.data)];
}

@ApiTags('Products')
@Controller('products')
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly excelTemplateService: ExcelTemplateService,
  ) {}

  @Post()
  @Roles([user_role.ADMIN])
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'images', maxCount: MAX_PRODUCT_IMAGES }]),
  )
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
      allowedSortBy: [
        'created_at',
        'name',
        'base_price',
        'sale_price',
        'sold_count',
        'view_count',
      ],
      searchBy: ['name', 'description', 'sku', 'category_name', 'brand_name'],
      searchKey: 'q',
      rangeFields: ['base_price'],
      schema: z.object({
        q: z.string().trim().max(80).optional(),
        sku: z.string().optional(),
        barcode: z.string().optional(),
        status: z.nativeEnum(product_status).optional(),
        category_id: z.string().optional(),
        category_name: z.string().optional(),
        tag_name: z.string().trim().max(80).optional(),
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
        in_stock_only: z
          .preprocess((val) => val === 'true', z.boolean())
          .optional(),
        has_brand: z
          .preprocess((val) => val === 'true', z.boolean())
          .optional(),
        on_sale: z.preprocess((val) => val === 'true', z.boolean()).optional(),
        include_descendants: z
          .preprocess((val) => val === 'true', z.boolean())
          .optional(),
      }),
    })
    query: FilterParseResult<any>,
    @CurrentUser() user?: User,
    @CurrentCustomer() customer?: Customer,
    @Query('ids') ids?: string | string[],
  ) {
    const productIds = parseProductIds(ids);
    if (productIds.length > 0) {
      query.prismaQuery.where = {
        ...query.prismaQuery.where,
        id: { in: productIds },
      };
    }

    const pricingUser = resolveProductPricingUser(user, customer);
    const { data, pagination, meta } = await this.productService.findAll(
      query.prismaQuery,
      pricingUser,
    );
    const response = PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      pagination.total,
      'Products retrieved successfully',
    );
    Object.assign(response.meta, meta);
    return response;
  }

  @Get('feed')
  @OptionalAuth()
  @ApiOperation({ summary: 'List products with cursor pagination' })
  async findFeed(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      allowGetBetweenDate: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: [
        'created_at',
        'name',
        'base_price',
        'sale_price',
        'sold_count',
        'view_count',
      ],
      searchBy: ['name', 'description', 'sku', 'category_name', 'brand_name'],
      searchKey: 'q',
      rangeFields: ['base_price'],
      schema: z.object({
        q: z.string().trim().max(80).optional(),
        sku: z.string().optional(),
        barcode: z.string().optional(),
        status: z.nativeEnum(product_status).optional(),
        category_id: z.string().optional(),
        category_name: z.string().optional(),
        tag_name: z.string().trim().max(80).optional(),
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
        in_stock_only: z
          .preprocess((val) => val === 'true', z.boolean())
          .optional(),
        has_brand: z
          .preprocess((val) => val === 'true', z.boolean())
          .optional(),
        on_sale: z.preprocess((val) => val === 'true', z.boolean()).optional(),
        include_descendants: z
          .preprocess((val) => val === 'true', z.boolean())
          .optional(),
      }),
    })
    query: FilterParseResult<any>,
    @Query('cursor') cursor?: string,
    @Query('page') page?: string,
    @Query('sort_by') sortBy?: ProductFeedSortField,
    @Query('sort') sort?: ProductFeedSortDirection,
    @CurrentUser() user?: User,
    @CurrentCustomer() customer?: Customer,
  ) {
    if (page !== undefined) {
      throw new UnprocessableEntityException(
        'page is not supported for product feeds',
      );
    }

    const pricingUser = resolveProductPricingUser(user, customer);
    const result = await this.productService.findFeed(
      { where: query.prismaQuery.where, take: query.limit },
      {
        cursor,
        sortBy: sortBy ?? 'created_at',
        direction: sort ?? 'desc',
      },
      pricingUser,
    );
    const response = CursorPaginatedResponse.from(
      result.data,
      result.pagination.limit,
      result.pagination.total,
      result.pagination.nextCursor,
      result.pagination.hasNextPage,
      'Products retrieved successfully',
    );
    Object.assign(response.meta, result.meta);
    return response;
  }

  @Get('stats/global')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Get global product statistics' })
  async getGlobalStats() {
    return this.productService.getGlobalStats();
  }

  @Get('export')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Export products list to Excel (.xlsx)' })
  @ApiQuery({ name: 'status', required: false, enum: product_status })
  @ApiQuery({ name: 'category_id', required: false, type: String })
  @ApiQuery({ name: 'brand_id', required: false, type: String })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({
    name: 'fields',
    required: false,
    type: String,
    description: 'Comma separated list of fields to export',
  })
  async exportExcel(
    @Res() res: Response,
    @Query('status') status?: product_status,
    @Query('category_id') category_id?: string,
    @Query('brand_id') brand_id?: string,
    @Query('q') q?: string,
    @Query('fields') fieldsString?: string,
  ) {
    const fields = fieldsString ? fieldsString.split(',') : undefined;
    const { buffer, fileName } = await this.productService.exportExcel({
      status,
      category_id,
      brand_id,
      q,
      fields,
    });
    this.excelTemplateService.setExcelResponseHeaders(res, fileName);
    res.end(buffer);
  }

  @Get(':id')
  @OptionalAuth()
  @ApiOperation({ summary: 'Get product by ID' })
  async findOne(
    @Param('id') id: string,
    @Query('discount') discount?: string,
    @Query('include_discount') includeDiscount?: string,
    @CurrentUser() user?: User,
    @CurrentCustomer() customer?: Customer,
  ) {
    const pricingUser = resolveProductPricingUser(user, customer);
    return this.productService.findOne(
      id,
      pricingUser,
      discount === 'true' || includeDiscount === 'true',
    );
  }

  @Get(':id/related')
  @OptionalAuth()
  @ApiOperation({ summary: 'List products related by category hierarchy' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findRelated(
    @Param('id') id: string,
    @Query('limit') limit?: string,
    @CurrentUser() user?: User,
    @CurrentCustomer() customer?: Customer,
  ) {
    return this.productService.findRelated(
      id,
      Number(limit) || 20,
      resolveProductPricingUser(user, customer),
    );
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
  async findBySlug(
    @Param('slug') slug: string,
    @Query('discount') discount?: string,
    @Query('include_discount') includeDiscount?: string,
    @CurrentUser() user?: User,
    @CurrentCustomer() customer?: Customer,
  ) {
    const pricingUser = resolveProductPricingUser(user, customer);
    return this.productService.findBySlug(
      slug,
      pricingUser,
      discount === 'true' || includeDiscount === 'true',
    );
  }

  @Post(':id/views')
  @OptionalAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Record a product view' })
  recordView(
    @Param('id') id: string,
    @CurrentUser() user?: User,
    @GuestId() guestId?: string,
  ) {
    const visitorId = user?.id
      ? `user:${user.id}`
      : guestId
        ? `guest:${guestId}`
        : null;

    if (!visitorId) {
      throw new BadRequestError('Viewer identity is required');
    }

    return this.productService.recordView(id, visitorId);
  }

  @Patch(':id')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'images', maxCount: MAX_PRODUCT_IMAGES }]),
  )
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
  @ApiOperation({ summary: 'Permanently delete a product' })
  remove(@Param('id') id: string) {
    return this.productService.hardRemove(id);
  }

  @Get('views/popular')
  @Public()
  @ApiOperation({ summary: 'Get popular products and categories' })
  getProductsPopular() {
    return this.productService.getProductsPopular();
  }
}
