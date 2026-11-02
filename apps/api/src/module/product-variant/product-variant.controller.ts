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
import { user_role, type User } from '@prisma/client';
import {
  FilterParse,
  type FilterParseResult,
} from 'common/decorators/filter-parse.decorator';
import { OptionalAuth } from 'common/decorators/option-auth.decorator';
import { Roles } from 'common/decorators/roles.decorator';
import { User as CurrentUser } from 'common/decorators/user.decorator';
import { PaginatedResponse } from 'common/response/success/success';
import { z } from 'zod';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { ProductVariantService } from './product-variant.service';
import { serializeProductVariantForAccess } from './utils/product-variant-response.utils';

@ApiTags('Product Variants')
@Controller('product-variants')
export class ProductVariantController {
  constructor(private readonly variantService: ProductVariantService) {}

  @Post()
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Create a new product variant' })
  async create(@Body() createVariantDto: CreateProductVariantDto) {
    const data = await this.variantService.create(createVariantDto);
    return {
      success: true,
      message: 'Product variant created successfully',
      data,
    };
  }

  @Get('product/:productId')
  @OptionalAuth()
  @ApiOperation({ summary: 'List all variants for a product' })
  async findAll(
    @Param('productId') productId: string,
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      allowedSortBy: ['created_at', 'name', 'sku', 'price'],
      searchBy: ['name', 'sku', 'barcode'],
      schema: z.object({
        is_active: z.coerce.boolean().optional(),
      }),
    })
    query: FilterParseResult<{ is_active?: boolean }>,
    @CurrentUser() user?: User,
  ) {
    const { items, total } = await this.variantService.findAllByProduct(
      productId,
      query.prismaQuery,
    );
    return PaginatedResponse.from(
      items.map((item) => serializeProductVariantForAccess(item, user)),
      query.page,
      query.limit,
      total,
      'Product variants fetched successfully',
    );
  }

  @Get(':id')
  @OptionalAuth()
  @ApiOperation({ summary: 'Get variant by ID' })
  async findOne(@Param('id') id: string, @CurrentUser() user?: User) {
    const data = await this.variantService.findOne(id);
    return {
      success: true,
      message: 'Product variant details fetched successfully',
      data: serializeProductVariantForAccess(data, user),
    };
  }

  @Patch(':id')
  @Roles([user_role.ADMIN, user_role.STAFF])
  @ApiOperation({ summary: 'Update a variant' })
  async update(
    @Param('id') id: string,
    @Body() updateVariantDto: UpdateProductVariantDto,
  ) {
    const data = await this.variantService.update(id, updateVariantDto);
    return {
      success: true,
      message: 'Product variant updated successfully',
      data,
    };
  }

  @Delete(':id')
  @Roles([user_role.ADMIN])
  @ApiOperation({ summary: 'Permanently delete a variant' })
  async remove(@Param('id') id: string) {
    await this.variantService.hardRemove(id);
    return {
      success: true,
      message: 'Product variant deleted successfully',
    };
  }
}
