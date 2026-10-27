import { Injectable } from '@nestjs/common';
import { InventoryRepository } from '../repositories/inventory.repository';

@Injectable()
export class GetLowStockAlertsUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(query?: { skip?: number; take?: number }) {
    const { skip = 0, take = 20 } = query || {};
    const allTracked =
      await this.inventoryRepository.findTrackedActiveOrderedByQuantity();

    const lowStockItems = allTracked.filter(
      (inventory) => inventory.quantity <= inventory.min_quantity,
    );

    return {
      data: lowStockItems.slice(skip, skip + take),
      total: lowStockItems.length,
    };
  }
}
