import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { type User as IUser, user_role } from '@prisma/client';
import type { FilterParseResult } from 'common/decorators/filter-parse.decorator';
import { FilterParse } from 'common/decorators/filter-parse.decorator';
import { Roles } from 'common/decorators/roles.decorator';
import { User } from 'common/decorators/user.decorator';
import { PaginatedResponse } from 'common/response/success/success';
import { z } from 'zod';
import { UpdateStockDto } from './dto/update-stock.dto';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory')
@Controller('inventory')
@Roles([user_role.ADMIN, user_role.STAFF])
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get inventory statistics for dashboard' })
  getStats() {
    return this.inventoryService.getStats();
  }

  @Get()
  async findAll(
    @FilterParse({
      allowPagination: true,
      allowSorting: true,
      defaultSortBy: 'updated_at',
      defaultSort: 'desc',
      allowedSortBy: [
        'product_name',
        'quantity',
        'reserved',
        'min_quantity',
        'updated_at',
      ],
      searchBy: ['product_name', 'variant_name'],
      schema: z.object({
        is_tracking: z
          .string()
          .transform((v) => v === 'true')
          .optional(),
        low_stock: z
          .string()
          .transform((v) => v === 'true')
          .optional(),
      }),
    })
    query: FilterParseResult<any>,
  ) {
    const { data, total } = await this.inventoryService.findAll(
      query.prismaQuery,
    );

    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      total,
      'Inventory list fetched successfully',
    );
  }

  @Get('product/:productId')
  @ApiOperation({ summary: 'Get inventory for a product' })
  getByProduct(@Param('productId') productId: string) {
    return this.inventoryService.getByProduct(productId);
  }

  @Get('variant/:variantId')
  @ApiOperation({ summary: 'Get inventory for a variant' })
  getByVariant(@Param('variantId') variantId: string) {
    return this.inventoryService.getByVariant(variantId);
  }

  @Post(':id/update')
  @ApiOperation({ summary: 'Update stock levels' })
  @ApiResponse({ status: 200, description: 'Stock updated and logged' })
  updateStock(
    @Param('id') id: string,
    @Body() updateStockDto: UpdateStockDto,
    @User() user: IUser,
  ) {
    return this.inventoryService.updateStock(id, updateStockDto, user.id);
  }
  @Get(':id/logs')
  @ApiOperation({ summary: 'Get history logs for an inventory item' })
  getLogs(@Param('id') id: string) {
    return this.inventoryService.getLogs(id);
  }
}
