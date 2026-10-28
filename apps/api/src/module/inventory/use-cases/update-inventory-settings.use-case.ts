import { Injectable, NotFoundException } from '@nestjs/common';
import { Inventory, Prisma } from '@prisma/client';
import { InventoryRepository } from '../repositories/inventory.repository';

export type UpdateInventorySettingsInput = {
  quantity?: number;
  min_quantity?: number;
  is_tracking?: boolean;
};

@Injectable()
export class UpdateInventorySettingsUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async byProductId(
    productId: string,
    data: UpdateInventorySettingsInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    const client = this.inventoryRepository.client(tx);
    const inventory = await this.inventoryRepository.findByProductId(
      productId,
      client,
    );

    if (!inventory) {
      throw new NotFoundException(
        `Inventory record not found for product ID ${productId}`,
      );
    }

    const updated = await this.inventoryRepository.updateByProductId(
      productId,
      {
        quantity: data.quantity,
        min_quantity: data.min_quantity,
        is_tracking: data.is_tracking,
      },
      client,
    );

    if (data.quantity !== undefined) {
      await this.inventoryRepository.updateProductQuantity(
        productId,
        { quantity: data.quantity },
        client,
      );
    }

    return updated;
  }
}
