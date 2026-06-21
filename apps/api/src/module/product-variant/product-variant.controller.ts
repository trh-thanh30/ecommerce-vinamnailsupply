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
import { Permission } from 'app/common/authorization/permission.constants';
import {
  FilterParse,
  type FilterParseResult,
} from 'common/decorators/filter-parse.decorator';
import { Public } from 'common/decorators/public.decorator';
import { RequirePermissions } from 'common/decorators/permissions.decorator';
import { PaginatedResponse } from 'common/response/success/success';
import { z } from 'zod';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { ProductVariantService } from './product-variant.service';

@ApiTags('Product Variants')
@Controller('product-variants')
export class ProductVariantController {
  constructor(private readonly variantService: ProductVariantService) {}

  @Post()
  @RequirePermissions(Permission.PRODUCT_VARIANT_CREATE)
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
  @Public()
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
  ) {
    const { items, total } = await this.variantService.findAllByProduct(
      productId,
      query.prismaQuery,
    );
    return PaginatedResponse.from(
      items,
      query.page,
      query.limit,
      total,
      'Product variants fetched successfully',
    );
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get variant by ID' })
  async findOne(@Param('id') id: string) {
    const data = await this.variantService.findOne(id);
    return {
      success: true,
      message: 'Product variant details fetched successfully',
      data,
    };
  }

  @Patch(':id')
  @RequirePermissions(Permission.PRODUCT_VARIANT_UPDATE)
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
  @RequirePermissions(Permission.PRODUCT_VARIANT_DELETE)
  @ApiOperation({ summary: 'Delete a variant (soft delete)' })
  async remove(@Param('id') id: string) {
    await this.variantService.remove(id);
    return {
      success: true,
      message: 'Product variant deleted successfully',
    };
  }
}
