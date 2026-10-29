import { OrderAdminRepository } from '../repositories/order-admin.repository';
import { inventory_action } from '@prisma/client';

describe('OrderAdminRepository inventory allocation', () => {
  it('decrements inventory only when the requested quantity is still available', async () => {
    const updatedInventory = {
      id: 'inventory-id',
      quantity: 1,
      product_id: 'product-id',
      variant_id: null,
    };
    const prisma = {
      inventory: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue(updatedInventory),
      },
    };
    const repository = new OrderAdminRepository(prisma as never);

    const result = await repository.decrementInventoryQuantityIfAvailable(
      'inventory-id',
      3,
    );

    expect(prisma.inventory.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'inventory-id',
        quantity: { gte: 3 },
      },
      data: { quantity: { decrement: 3 } },
    });
    expect(prisma.inventory.findUniqueOrThrow).toHaveBeenCalledWith({
      where: { id: 'inventory-id' },
    });
    expect(result).toEqual(updatedInventory);
  });

  it('returns null without reading an updated row when concurrent stock is insufficient', async () => {
    const prisma = {
      inventory: {
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        findUniqueOrThrow: jest.fn(),
      },
    };
    const repository = new OrderAdminRepository(prisma as never);

    await expect(
      repository.decrementInventoryQuantityIfAvailable('inventory-id', 3),
    ).resolves.toBeNull();
    expect(prisma.inventory.findUniqueOrThrow).not.toHaveBeenCalled();
  });

  it('derives processed order stock from export and return ledger entries', async () => {
    const prisma = {
      inventoryLog: {
        aggregate: jest.fn().mockResolvedValue({
          _sum: { quantity: -3 },
        }),
      },
    };
    const repository = new OrderAdminRepository(prisma as never);

    const quantity = await repository.findProcessedInventoryQuantityForOrder(
      'inventory-id',
      'order-id',
    );

    expect(prisma.inventoryLog.aggregate).toHaveBeenCalledWith({
      where: {
        inventory_id: 'inventory-id',
        ref_id: 'order-id',
        action: {
          in: [inventory_action.EXPORT, inventory_action.RETURN],
        },
      },
      _sum: { quantity: true },
    });
    expect(quantity).toBe(3);
  });
});
