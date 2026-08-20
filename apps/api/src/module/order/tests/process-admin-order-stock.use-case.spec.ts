import { order_status } from '@prisma/client';
import { ProcessAdminOrderStockUseCase } from '../use-cases/process-admin-order-stock.use-case';

describe('ProcessAdminOrderStockUseCase', () => {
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
});
