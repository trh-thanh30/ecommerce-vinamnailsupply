import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { user_role } from '@prisma/client';
import { Roles } from 'common/decorators/roles.decorator';
import { User } from 'common/decorators/user.decorator';
import { UpdateStockDto } from './dto/update-stock.dto';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory')
@Controller('inventory')
@Roles([user_role.ADMIN, user_role.STAFF])
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('alerts/low-stock')
  @ApiOperation({
    summary: 'Get low stock alerts (when quantity <= min_quantity)',
  })
  @ApiResponse({
    status: 200,
    description: 'Return paginated low stock inventory items',
  })
  getLowStockAlerts(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const skip =
      page && limit ? (parseInt(page) - 1) * parseInt(limit) : undefined;
    const take = limit ? parseInt(limit) : undefined;
    return this.inventoryService.getLowStockAlerts({ skip, take });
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
    @User('id') userId: string,
  ) {
    return this.inventoryService.updateStock(id, updateStockDto, userId);
  }
}
