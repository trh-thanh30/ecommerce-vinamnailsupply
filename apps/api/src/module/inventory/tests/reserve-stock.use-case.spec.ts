import { ReserveStockUseCase } from '../use-cases/reserve-stock.use-case';

describe('ReserveStockUseCase', () => {
  it('rejects missing inventory records', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue(null),
      updateById: jest.fn(),
    } as any;
    const useCase = new ReserveStockUseCase(repository);

    await expect(useCase.execute('inventory-1', 1)).rejects.toThrow(
      'Inventory record not found',
    );
    expect(repository.updateById).not.toHaveBeenCalled();
  });

  it('rejects reservation above available stock', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue({ quantity: 5, reserved: 3 }),
      updateById: jest.fn(),
    } as any;
    const useCase = new ReserveStockUseCase(repository);

    await expect(useCase.execute('inventory-1', 3)).rejects.toThrow(
      'Insufficient available stock to reserve',
    );
    expect(repository.updateById).not.toHaveBeenCalled();
  });

  it('increments reserved quantity when stock is available', async () => {
    const repository = {
      findById: jest.fn().mockResolvedValue({ quantity: 5, reserved: 2 }),
      updateById: jest.fn().mockResolvedValue({}),
    } as any;
    const useCase = new ReserveStockUseCase(repository);

    await useCase.execute('inventory-1', 3);

    expect(repository.updateById).toHaveBeenCalledWith('inventory-1', {
      reserved: { increment: 3 },
    });
  });
});
