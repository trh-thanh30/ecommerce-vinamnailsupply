import { order_status } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { ProcessAdminOrderStockUseCase } from '../use-cases/process-admin-order-stock.use-case';

describe('ProcessAdminOrderStockUseCase', () => {
  const buildDependencies = (availableQuantity = 10) => {
    const orderAdminRepository = {
      findInventoryForOrderItem: jest.fn().mockResolvedValue({
        id: 'inventory-id',
        product_id: 'product-id',
        variant_id: null,
        quantity: availableQuantity,
        is_tracking: true,
      }),
      decrementInventoryQuantityIfAvailable: jest.fn().mockResolvedValue(
        availableQuantity >= 3
          ? {
              id: 'inventory-id',
              product_id: 'product-id',
              variant_id: null,
              quantity: availableQuantity - 3,
            }
          : null,
      ),
      findInventoryById: jest.fn().mockResolvedValue({
        id: 'inventory-id',
        quantity: availableQuantity,
      }),
      decrementProductQuantity: jest.fn(),
      decrementVariantQuantity: jest.fn(),
      createInventoryLog: jest.fn(),
    };
    const orderRepository = {
      incrementProductSoldCount: jest.fn(),
      incrementComboSoldCount: jest.fn(),
    };

    return {
      orderAdminRepository,
      orderRepository,
      useCase: new ProcessAdminOrderStockUseCase(
        orderAdminRepository as never,
        orderRepository as never,
      ),
    };
  };

  const buildOrder = () => ({
    id: 'order-id',
    order_code: 'ORD000001',
    created_by_id: 'admin-id',
    items: [
      {
        id: 'line-1',
        product_id: 'product-id',
        variant_id: null,
        combo_id: null,
        name: 'Desk',
        quantity: 2,
      },
      {
        id: 'line-2',
        product_id: 'product-id',
        variant_id: null,
        combo_id: null,
        name: 'Desk',
        quantity: 1,
      },
    ],
  });

  const useCase = new ProcessAdminOrderStockUseCase({} as never, {} as never);

  it('does not deduct stock again when restoring a cancelled order', () => {
    expect(
      useCase.shouldProcess(order_status.CANCELLED, order_status.PROCESSING),
    ).toBe(false);
    expect(
      useCase.shouldProcess(order_status.CANCELLED, order_status.SHIPPING),
    ).toBe(false);
  });

  it('still deducts stock when an admin order enters processing normally', () => {
    expect(
      useCase.shouldProcess(order_status.CONFIRMED, order_status.PROCESSING),
    ).toBe(true);
  });

  it('checks and deducts the combined quantity for duplicate product lines once', async () => {
    const { orderAdminRepository, useCase } = buildDependencies(3);
    const tx = { transaction: true };

    await useCase.execute(buildOrder() as never, tx as never);

    expect(
      orderAdminRepository.findInventoryForOrderItem,
    ).toHaveBeenCalledTimes(1);
    expect(
      orderAdminRepository.decrementInventoryQuantityIfAvailable,
    ).toHaveBeenCalledWith('inventory-id', 3, tx);
    expect(orderAdminRepository.decrementProductQuantity).toHaveBeenCalledWith(
      'product-id',
      3,
      tx,
    );
    expect(orderAdminRepository.createInventoryLog).toHaveBeenCalledWith(
      expect.objectContaining({
        quantity: -3,
        before_qty: 3,
        after_qty: 0,
      }),
      tx,
    );
  });

  it('rejects duplicate lines when their combined quantity exceeds stock', async () => {
    const { orderAdminRepository, useCase } = buildDependencies(2);
    const execution = useCase.execute(buildOrder() as never, {} as never);

    await expect(execution).rejects.toThrow(BadRequestError);
    await expect(execution).rejects.toThrow('Available 2, requested 3');

    expect(
      orderAdminRepository.decrementInventoryQuantityIfAvailable,
    ).toHaveBeenCalledWith('inventory-id', 3, {});
    expect(
      orderAdminRepository.decrementProductQuantity,
    ).not.toHaveBeenCalled();
    expect(orderAdminRepository.createInventoryLog).not.toHaveBeenCalled();
  });

  it('rejects when another transaction consumes stock after the initial read', async () => {
    const { orderAdminRepository, useCase } = buildDependencies(3);
    orderAdminRepository.decrementInventoryQuantityIfAvailable.mockResolvedValue(
      null,
    );
    orderAdminRepository.findInventoryById.mockResolvedValue({
      id: 'inventory-id',
      quantity: 0,
    });

    await expect(
      useCase.execute(buildOrder() as never, {} as never),
    ).rejects.toThrow('Available 0, requested 3');

    expect(
      orderAdminRepository.decrementProductQuantity,
    ).not.toHaveBeenCalled();
    expect(orderAdminRepository.createInventoryLog).not.toHaveBeenCalled();
  });
});
