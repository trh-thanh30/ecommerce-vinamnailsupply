import { Injectable } from '@nestjs/common';
import { Inventory, Prisma } from '@prisma/client';
import { UpdateStockDto } from '../dto/update-stock.dto';
import { InventoryRepository } from '../repositories/inventory.repository';
import {
  assertInventoryExists,
  assertNonNegativeStock,
  calculateStockChange,
} from './inventory-business-rules';

@Injectable()
export class UpdateStockUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(
    inventoryId: string,
    dto: UpdateStockDto,
    userId?: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    const client = this.inventoryRepository.client(tx);
    const inventory = await this.inventoryRepository.findById(
      inventoryId,
      client,
    );

    assertInventoryExists(inventory);

    const { action, quantity, note, ref_id } = dto;
    const change = calculateStockChange(action, quantity);
    assertNonNegativeStock(inventory.quantity + change);

    const execute = async (transaction: Prisma.TransactionClient) => {
      const updated = await this.inventoryRepository.updateById(
        inventoryId,
        { quantity: { increment: change } },
        transaction,
      );

      if (updated.product_id) {
        await this.inventoryRepository.updateProductQuantity(
          updated.product_id,
          { quantity: { increment: change } },
          transaction,
        );
      } else if (updated.variant_id) {
        await this.inventoryRepository.updateVariantQuantity(
          updated.variant_id,
          { quantity: { increment: change } },
          transaction,
        );
      }

      await this.inventoryRepository.createLog(
        {
          inventory_id: inventoryId,
          action,
          quantity: change,
          before_qty: inventory.quantity,
          after_qty: updated.quantity,
          note,
          ref_id,
          created_by: userId,
        },
        transaction,
      );

      return updated;
    };

    if (tx) {
      return execute(tx);
    }

    return this.inventoryRepository.transaction(execute);
  }
}
