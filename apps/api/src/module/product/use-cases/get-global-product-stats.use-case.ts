import { Injectable } from '@nestjs/common';
import { InventoryService } from '../../inventory/inventory.service';
import { ProductRepository } from '../repositories/product.repository';

@Injectable()
export class GetGlobalProductStatsUseCase {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly inventoryService: InventoryService,
  ) {}

  async execute() {
    const stats = await this.inventoryService.getStats();
    const [totalProducts, activeProducts] = await Promise.all([
      this.productRepository.countProducts({ is_deleted: false }),
      this.productRepository.countProducts({
        is_deleted: false,
        status: 'ACTIVE',
      }),
    ]);

    return {
      total_products: totalProducts,
      active_products: activeProducts,
      low_stock_count: stats.data.low_stock_items,
      out_of_stock_count: stats.data.out_of_stock_items,
      total_inventory: stats.data.total_quantity,
    };
  }
}
