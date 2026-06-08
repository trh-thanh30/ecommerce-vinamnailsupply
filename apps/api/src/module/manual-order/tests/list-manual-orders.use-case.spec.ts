import { ListManualOrdersUseCase } from '../use-cases/list-manual-orders.use-case';
import { buildManualOrder } from './manual-order-test-helpers';

describe('ListManualOrdersUseCase', () => {
  it('returns serialized rows with pagination', async () => {
    const repository = {
      list: jest.fn().mockResolvedValue([[buildManualOrder()], 1]),
    };

    const result = await new ListManualOrdersUseCase(repository as any).execute(
      {
        where: { status: 'DRAFT' },
        skip: 0,
        take: 10,
        orderBy: [{ created_at: 'desc' }],
      },
    );

    expect(repository.list).toHaveBeenCalledWith({
      where: { status: 'DRAFT' },
      skip: 0,
      take: 10,
      orderBy: [{ created_at: 'desc' }],
    });
    expect(result.pagination.total).toBe(1);
    expect(result.data[0].subtotal).toBe(10);
    expect(result.data[0].items[0].unit_price).toBe(10);
  });
});
