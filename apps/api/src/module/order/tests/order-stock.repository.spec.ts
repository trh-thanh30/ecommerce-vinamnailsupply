import { OrderAdminRepository } from '../repository/order-admin.repository';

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
});
