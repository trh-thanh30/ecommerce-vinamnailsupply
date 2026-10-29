import { Injectable } from '@nestjs/common';
import { InventoryRepository } from '../repositories/inventory.repository';
import {
  assertCanReserve,
  assertInventoryExists,
} from './inventory-business-rules';

@Injectable()
export class ReserveStockUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(inventoryId: string, quantity: number): Promise<void> {
    const inventory = await this.inventoryRepository.findById(inventoryId);

    assertInventoryExists(inventory);
    assertCanReserve(inventory, quantity);

    await this.inventoryRepository.updateById(inventoryId, {
      reserved: { increment: quantity },
    });
  }
}
