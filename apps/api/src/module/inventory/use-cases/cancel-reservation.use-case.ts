import { Injectable } from '@nestjs/common';
import { InventoryRepository } from '../repositories/inventory.repository';
import { assertInventoryExists } from './inventory-business-rules';

@Injectable()
export class CancelReservationUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(inventoryId: string, quantity: number): Promise<void> {
    const inventory = await this.inventoryRepository.findById(inventoryId);

    assertInventoryExists(inventory);

    await this.inventoryRepository.updateById(inventoryId, {
      reserved: { decrement: Math.min(inventory.reserved, quantity) },
    });
  }
}
