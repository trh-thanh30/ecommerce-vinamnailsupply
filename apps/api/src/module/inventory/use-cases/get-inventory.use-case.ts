import { Injectable, NotFoundException } from '@nestjs/common';
import { InventoryRepository } from '../repositories/inventory.repository';

@Injectable()
export class GetInventoryUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async byProduct(productId: string) {
    const inventory = await this.inventoryRepository.findByProductId(productId);

    if (!inventory) {
      throw new NotFoundException(
        'Inventory record not found for this product',
      );
    }

    return inventory;
  }

  async byVariant(variantId: string) {
    const inventory = await this.inventoryRepository.findByVariantId(variantId);

    if (!inventory) {
      throw new NotFoundException(
        'Inventory record not found for this variant',
      );
    }

    return inventory;
  }

  async byId(id: string) {
    const inventory = await this.inventoryRepository.findById(id);

    if (!inventory) {
      throw new NotFoundException('Inventory record not found');
    }

    return inventory;
  }
}
