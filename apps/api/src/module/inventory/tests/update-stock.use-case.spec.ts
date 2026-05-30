import { inventory_action } from '@prisma/client';
import { UpdateStockUseCase } from '../use-cases/update-stock.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    client: jest.fn((tx) => tx ?? { client: true }),
    findById: jest.fn().mockResolvedValue({
      id: 'inventory-1',
      product_id: 'product-1',
      variant_id: null,
      quantity: 10,
    }),
    updateById: jest.fn().mockResolvedValue({
      id: 'inventory-1',
      product_id: 'product-1',
      variant_id: null,
      quantity: 7,
    }),
    updateProductQuantity: jest.fn().mockResolvedValue({}),
    updateVariantQuantity: jest.fn().mockResolvedValue({}),
    createLog: jest.fn().mockResolvedValue({}),
    transaction: jest.fn((fn) => fn({ tx: true })),
    ...overrides,
  } as any;
}

describe('UpdateStockUseCase', () => {
  it('rejects missing inventory records', async () => {
    const repository = makeRepository({
      findById: jest.fn().mockResolvedValue(null),
    });
    const useCase = new UpdateStockUseCase(repository);

    await expect(
      useCase.execute(
        'inventory-1',
        { action: inventory_action.EXPORT, quantity: 1 } as any,
        'user-1',
      ),
    ).rejects.toThrow('Inventory record not found');
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it('rejects stock changes that would make quantity negative', async () => {
    const repository = makeRepository({
      findById: jest.fn().mockResolvedValue({
        id: 'inventory-1',
        product_id: 'product-1',
        quantity: 2,
      }),
    });
    const useCase = new UpdateStockUseCase(repository);

    await expect(
      useCase.execute(
        'inventory-1',
        { action: inventory_action.EXPORT, quantity: 3 } as any,
        'user-1',
      ),
    ).rejects.toThrow('Insufficient stock for this operation');
    expect(repository.updateById).not.toHaveBeenCalled();
  });

  it('updates product quantity and creates stock log in a transaction', async () => {
    const repository = makeRepository();
    const useCase = new UpdateStockUseCase(repository);

    await expect(
      useCase.execute(
        'inventory-1',
        {
          action: inventory_action.EXPORT,
          quantity: 3,
          note: 'ship order',
          ref_id: 'order-1',
        } as any,
        'user-1',
      ),
    ).resolves.toMatchObject({ quantity: 7 });

    expect(repository.transaction).toHaveBeenCalled();
    expect(repository.updateById).toHaveBeenCalledWith(
      'inventory-1',
      { quantity: { increment: -3 } },
      { tx: true },
    );
    expect(repository.updateProductQuantity).toHaveBeenCalledWith(
      'product-1',
      { quantity: { increment: -3 } },
      { tx: true },
    );
    expect(repository.createLog).toHaveBeenCalledWith(
      {
        inventory_id: 'inventory-1',
        action: inventory_action.EXPORT,
        quantity: -3,
        before_qty: 10,
        after_qty: 7,
        note: 'ship order',
        ref_id: 'order-1',
        created_by: 'user-1',
      },
      { tx: true },
    );
  });

  it('uses the provided transaction and syncs variant quantity', async () => {
    const tx = { tx: true };
    const repository = makeRepository({
      findById: jest.fn().mockResolvedValue({
        id: 'inventory-1',
        product_id: null,
        variant_id: 'variant-1',
        quantity: 10,
      }),
      updateById: jest.fn().mockResolvedValue({
        id: 'inventory-1',
        product_id: null,
        variant_id: 'variant-1',
        quantity: 15,
      }),
    });
    const useCase = new UpdateStockUseCase(repository);

    await useCase.execute(
      'inventory-1',
      { action: inventory_action.IMPORT, quantity: 5 } as any,
      undefined,
      tx as any,
    );

    expect(repository.transaction).not.toHaveBeenCalled();
    expect(repository.updateVariantQuantity).toHaveBeenCalledWith(
      'variant-1',
      { quantity: { increment: 5 } },
      tx,
    );
  });
});
