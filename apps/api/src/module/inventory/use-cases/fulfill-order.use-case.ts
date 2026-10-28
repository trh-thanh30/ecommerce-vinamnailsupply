import { Injectable } from '@nestjs/common';
import { inventory_action } from '@prisma/client';
import { InventoryRepository } from '../repositories/inventory.repository';
import {
  assertCanFulfill,
  assertInventoryExists,
} from './inventory-business-rules';

@Injectable()
export class FulfillOrderUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(inventoryId: string, quantity: number): Promise<void> {
    const inventory = await this.inventoryRepository.findById(inventoryId);

    assertInventoryExists(inventory);
    assertCanFulfill(inventory, quantity);

    await this.inventoryRepository.transaction(async (tx) => {
      const updated = await this.inventoryRepository.updateById(
        inventoryId,
        {
          quantity: { decrement: quantity },
          reserved: { decrement: quantity },
        },
        tx,
      );

      if (updated.product_id) {
        await this.inventoryRepository.updateProductQuantity(
          updated.product_id,
          { quantity: { decrement: quantity } },
          tx,
        );
      } else if (updated.variant_id) {
        await this.inventoryRepository.updateVariantQuantity(
          updated.variant_id,
          { quantity: { decrement: quantity } },
          tx,
        );
      }

      await this.inventoryRepository.createLog(
        {
          inventory_id: inventoryId,
          action: inventory_action.EXPORT,
          quantity: -quantity,
          before_qty: inventory.quantity,
          after_qty: updated.quantity,
          note: 'Order fulfilled',
        },
        tx,
      );
    });
  }
}
