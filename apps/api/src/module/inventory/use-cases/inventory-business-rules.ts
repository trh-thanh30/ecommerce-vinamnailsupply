import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Inventory, inventory_action } from '@prisma/client';

export function assertInventoryExists(
  inventory: Inventory | null,
  message = 'Inventory record not found',
): asserts inventory is Inventory {
  if (!inventory) {
    throw new NotFoundException(message);
  }
}

export function calculateStockChange(
  action: inventory_action,
  quantity: number,
) {
  switch (action) {
    case inventory_action.IMPORT:
    case inventory_action.RETURN:
      return quantity;
    case inventory_action.EXPORT:
    case inventory_action.DAMAGE:
      return -quantity;
    case inventory_action.ADJUST:
      return quantity;
  }
}

export function assertNonNegativeStock(quantity: number) {
  if (quantity < 0) {
    throw new BadRequestException('Insufficient stock for this operation');
  }
}

export function assertCanReserve(inventory: Inventory, quantity: number) {
  if (inventory.quantity - inventory.reserved < quantity) {
    throw new BadRequestException('Insufficient available stock to reserve');
  }
}

export function assertCanFulfill(inventory: Inventory, quantity: number) {
  if (inventory.reserved < quantity) {
    throw new BadRequestException(
      'Reserved quantity is less than fulfillment quantity',
    );
  }
}
