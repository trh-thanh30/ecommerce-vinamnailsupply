import { Injectable } from '@nestjs/common';
import { Inventory, Prisma } from '@prisma/client';
import { InventoryRepository } from '../repositories/inventory.repository';

export type CreateInventoryInput = {
  product_id?: string;
  variant_id?: string;
  product_name: string;
  variant_name?: string;
  quantity?: number;
  min_quantity?: number;
  is_tracking?: boolean;
};

@Injectable()
export class CreateInventoryUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  execute(
    data: CreateInventoryInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Inventory> {
    return this.inventoryRepository.create(
      {
        product_id: data.product_id,
        variant_id: data.variant_id,
        product_name: data.product_name,
        variant_name: data.variant_name,
        quantity: data.quantity ?? 0,
        min_quantity: data.min_quantity ?? 0,
        is_tracking: data.is_tracking ?? false,
        reserved: 0,
      },
      this.inventoryRepository.client(tx),
    );
  }
}
