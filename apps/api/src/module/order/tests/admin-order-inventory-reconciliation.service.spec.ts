import { BadRequestError } from 'app/common/response';
import { AdminOrderInventoryReconciliationService } from '../services/admin-order-inventory-reconciliation.service';

const tx = { transaction: true };
const actor = { id: 'admin-id' };
const order = {
  id: 'order-id',
  order_code: 'ORD000001',
  items: [
    {
      product_id: 'product-id',
      variant_id: null,
      combo_id: null,
      name: 'Gel polish',
      quantity: 2,
    },
  ],
};

function calculatedItem(quantity: number) {
  return {
    productId: 'product-id',
    variantId: null,
    name: 'Gel polish',
    sku: 'GEL-1',
    attributes: {},
    imageUrl: null,
    unitPrice: 10,
    quantity,
    totalPrice: quantity * 10,
    lineNote: null,
    taxCategoryId: null,
    taxCategoryCode: null,
    taxCategoryName: null,
    taxRate: 20,
    taxAmount: 2,
    taxLabel: 'VAT' as const,
  };
}

function buildRepository() {
  return {
    findInventoryForOrderItem: jest.fn().mockResolvedValue({
      id: 'inventory-id',
      is_tracking: true,
      product_id: 'product-id',
      variant_id: null,
    }),
    decrementInventoryQuantityIfAvailable: jest.fn().mockResolvedValue({
      id: 'inventory-id',
      quantity: 7,
      product_id: 'product-id',
      variant_id: null,
    }),
    findInventoryById: jest.fn(),
    findProcessedInventoryQuantityForOrder: jest.fn().mockResolvedValue(2),
    incrementInventoryQuantity: jest.fn().mockResolvedValue({
      id: 'inventory-id',
      quantity: 10,
      product_id: 'product-id',
      variant_id: null,
    }),
    adjustProductQuantity: jest.fn(),
    adjustVariantQuantity: jest.fn(),
    adjustProductSoldCount: jest.fn(),
    adjustComboSoldCount: jest.fn(),
    createInventoryLog: jest.fn(),
  };
}

describe('AdminOrderInventoryReconciliationService', () => {
  it('deducts only the positive quantity delta', async () => {
    const repository = buildRepository();
    const service = new AdminOrderInventoryReconciliationService(
      repository as never,
    );

    const result = await service.reconcile(
      order,
      [calculatedItem(5)],
      actor as never,
      tx as never,
    );

    expect(
      repository.decrementInventoryQuantityIfAvailable,
    ).toHaveBeenCalledWith('inventory-id', 3, tx);
    expect(repository.adjustProductQuantity).toHaveBeenCalledWith(
      'product-id',
      -3,
      tx,
    );
    expect(repository.adjustProductSoldCount).toHaveBeenCalledWith(
      'product-id',
      3,
      tx,
    );
    expect(result).toEqual({ adjustedLineCount: 1, inventoryDeltaUnits: 3 });
  });

  it('returns the negative quantity delta to stock', async () => {
    const repository = buildRepository();
    const service = new AdminOrderInventoryReconciliationService(
      repository as never,
    );

    const result = await service.reconcile(
      order,
      [calculatedItem(1)],
      actor as never,
      tx as never,
    );

    expect(repository.incrementInventoryQuantity).toHaveBeenCalledWith(
      'inventory-id',
      1,
      tx,
    );
    expect(repository.adjustProductQuantity).toHaveBeenCalledWith(
      'product-id',
      1,
      tx,
    );
    expect(repository.adjustProductSoldCount).toHaveBeenCalledWith(
      'product-id',
      -1,
      tx,
    );
    expect(result).toEqual({ adjustedLineCount: 1, inventoryDeltaUnits: -1 });
  });

  it('throws when the atomic stock deduction cannot satisfy the delta', async () => {
    const repository = buildRepository();
    repository.decrementInventoryQuantityIfAvailable.mockResolvedValue(null);
    repository.findInventoryById.mockResolvedValue({ quantity: 1 });
    const service = new AdminOrderInventoryReconciliationService(
      repository as never,
    );

    await expect(
      service.reconcile(
        order,
        [calculatedItem(5)],
        actor as never,
        tx as never,
      ),
    ).rejects.toMatchObject<Partial<BadRequestError>>({
      code: 'ORDER_EDIT_INSUFFICIENT_STOCK',
    });
    expect(repository.adjustProductQuantity).not.toHaveBeenCalled();
    expect(repository.createInventoryLog).not.toHaveBeenCalled();
  });

  it('does not return stock for an existing line that was never exported', async () => {
    const repository = buildRepository();
    repository.findProcessedInventoryQuantityForOrder.mockResolvedValue(0);
    const service = new AdminOrderInventoryReconciliationService(
      repository as never,
    );

    const result = await service.reconcile(
      order,
      [],
      actor as never,
      tx as never,
    );

    expect(repository.incrementInventoryQuantity).not.toHaveBeenCalled();
    expect(repository.adjustProductQuantity).not.toHaveBeenCalled();
    expect(repository.createInventoryLog).not.toHaveBeenCalled();
    expect(result).toEqual({ adjustedLineCount: 0, inventoryDeltaUnits: 0 });
  });

  it('reconciles each tracked line against its actual exported quantity', async () => {
    const repository = buildRepository();
    repository.findProcessedInventoryQuantityForOrder.mockResolvedValue(1);
    const service = new AdminOrderInventoryReconciliationService(
      repository as never,
    );

    await service.reconcile(
      order,
      [calculatedItem(3)],
      actor as never,
      tx as never,
    );

    expect(
      repository.decrementInventoryQuantityIfAvailable,
    ).toHaveBeenCalledWith('inventory-id', 2, tx);
  });

  it('returns only the lines actually exported for a partially processed order', async () => {
    const repository = buildRepository();
    repository.findInventoryForOrderItem.mockImplementation(
      ({ product_id }: { product_id: string }) =>
        Promise.resolve({
          id: product_id === 'product-a' ? 'inventory-a' : 'inventory-b',
          is_tracking: true,
          product_id,
          variant_id: null,
        }),
    );
    repository.findProcessedInventoryQuantityForOrder.mockImplementation(
      (inventoryId: string) =>
        Promise.resolve(inventoryId === 'inventory-a' ? 2 : 0),
    );
    repository.incrementInventoryQuantity.mockImplementation(
      (inventoryId: string, quantity: number) =>
        Promise.resolve({
          id: inventoryId,
          quantity: 10 + quantity,
          product_id: inventoryId === 'inventory-a' ? 'product-a' : 'product-b',
          variant_id: null,
        }),
    );
    const service = new AdminOrderInventoryReconciliationService(
      repository as never,
    );

    const result = await service.reconcile(
      {
        ...order,
        items: [
          { ...order.items[0], product_id: 'product-a' },
          { ...order.items[0], product_id: 'product-b' },
        ],
      },
      [],
      actor as never,
      tx as never,
    );

    expect(repository.incrementInventoryQuantity).toHaveBeenCalledTimes(1);
    expect(repository.incrementInventoryQuantity).toHaveBeenCalledWith(
      'inventory-a',
      2,
      tx,
    );
    expect(result).toEqual({ adjustedLineCount: 1, inventoryDeltaUnits: -2 });
  });
});
