import { NotFoundError } from 'app/common/response';
import { GetManualOrderUseCase } from '../use-cases/get-manual-order.use-case';
import { buildManualOrder } from './manual-order-test-helpers';

describe('GetManualOrderUseCase', () => {
  it('returns a manual order by code', async () => {
    const repository = {
      findByCode: jest.fn().mockResolvedValue(buildManualOrder()),
    };

    const result = await new GetManualOrderUseCase(repository as any).execute(
      'MO000001',
    );

    expect(repository.findByCode).toHaveBeenCalledWith('MO000001');
    expect(result.manual_order_code).toBe('MO000001');
  });

  it('throws not found when the code is missing', async () => {
    const repository = { findByCode: jest.fn().mockResolvedValue(null) };

    await expect(
      new GetManualOrderUseCase(repository as any).execute('MO404'),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
