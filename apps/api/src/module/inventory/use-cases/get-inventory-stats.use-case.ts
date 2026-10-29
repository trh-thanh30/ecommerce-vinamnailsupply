import { Injectable } from '@nestjs/common';
import {
  activeInventoryWhere,
  InventoryRepository,
} from '../repositories/inventory.repository';

@Injectable()
export class GetInventoryStatsUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute() {
    const [total_items, tracked_items, total_quantity, allTracked] =
      await Promise.all([
        this.inventoryRepository.count(activeInventoryWhere),
        this.inventoryRepository.count({
          ...activeInventoryWhere,
          is_tracking: true,
        }),
        this.inventoryRepository.aggregateQuantity(activeInventoryWhere),
        this.inventoryRepository.findTrackedActive({
          quantity: true,
          min_quantity: true,
        }),
      ]);

    const low_stock_items = allTracked.filter(
      (inventory) =>
        inventory.quantity <= inventory.min_quantity && inventory.quantity > 0,
    ).length;
    const out_of_stock_items = allTracked.filter(
      (inventory) => inventory.quantity <= 0,
    ).length;

    return {
      success: true,
      data: {
        total_items,
        tracked_items,
        low_stock_items,
        out_of_stock_items,
        total_quantity: total_quantity._sum.quantity || 0,
      },
    };
  }
}
