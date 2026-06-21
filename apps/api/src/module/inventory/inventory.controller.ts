import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { inventory_action, type User as IUser } from '@prisma/client';
import { Permission } from 'app/common/authorization/permission.constants';
import type { FilterParseResult } from 'common/decorators/filter-parse.decorator';
import { FilterParse } from 'common/decorators/filter-parse.decorator';
import { RequirePermissions } from 'common/decorators/permissions.decorator';
import { User } from 'common/decorators/user.decorator';
import { PaginatedResponse } from 'common/response/success/success';
import { z } from 'zod';
import { UpdateStockDto } from './dto/update-stock.dto';
import { InventoryService } from './inventory.service';

type InventoryLogFilters = {
  action?: inventory_action;
  q?: string;
};

type InventoryListFilters = {
  is_tracking?: boolean;
  low_stock?: boolean;
};

@ApiTags('Inventory')
@Controller('inventory')
@RequirePermissions(Permission.INVENTORY_READ)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get inventory statistics for dashboard' })
  getStats() {
    return this.inventoryService.getStats();
  }

  @Get('logs')
  @ApiOperation({ summary: 'Get all inventory history logs' })
  async findAllLogs(
    @FilterParse({
      allowPagination: true,
      allowSorting: false,
      defaultSortBy: 'created_at',
      defaultSort: 'desc',
      schema: z.object({
        action: z.nativeEnum(inventory_action).optional(),
        q: z.string().optional(),
      }),
    })
    query: FilterParseResult<InventoryLogFilters>,
    @Query('q') search?: string,
  ) {
    const { data, total } = await this.inventoryService.getAllLogs({
      action: query.filters.action,
      search: search?.trim() || undefined,
      skip: query.prismaQuery.skip,
      take: query.prismaQuery.take,
    });

    return PaginatedResponse.from(
      data,
      query.page,
      query.limit,
      total,
      'Inventory logs fetched successfully',
    );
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
    query: FilterParseResult<InventoryListFilters>,
    @Query('q') search?: string,
  ) {
    const { data, total } = await this.inventoryService.findAll({
      ...query.prismaQuery,
      search: search?.trim() || undefined,
    });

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
  @RequirePermissions(Permission.INVENTORY_ADJUST)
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

  @Get(':id')
  @ApiOperation({ summary: 'Get a single inventory item by ID' })
  findOne(@Param('id') id: string) {
    return this.inventoryService.findById(id);
  }
}
