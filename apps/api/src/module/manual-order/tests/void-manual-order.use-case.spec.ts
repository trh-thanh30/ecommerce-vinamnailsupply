import { manual_order_status } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { VoidManualOrderUseCase } from '../use-cases/void-manual-order.use-case';
import { buildActor, buildManualOrder } from './manual-order-test-helpers';

describe('VoidManualOrderUseCase', () => {
  it('voids an active manual order', async () => {
    const repository = {
      findByCode: jest.fn().mockResolvedValue(buildManualOrder()),
      update: jest
        .fn()
        .mockResolvedValue(
          buildManualOrder({ status: manual_order_status.VOID }),
        ),
    };

    const result = await new VoidManualOrderUseCase(repository as any).execute(
      'MO000001',
      buildActor(),
    );

    expect(repository.update).toHaveBeenCalledWith('manual-order-1', {
      status: manual_order_status.VOID,
      updated_by_id: 'actor-1',
    });
    expect(result.status).toBe(manual_order_status.VOID);
  });

  it('returns an already void order without updating', async () => {
    const repository = {
      findByCode: jest
        .fn()
        .mockResolvedValue(
          buildManualOrder({ status: manual_order_status.VOID }),
        ),
      update: jest.fn(),
    };

    const result = await new VoidManualOrderUseCase(repository as any).execute(
      'MO000001',
      buildActor(),
    );

    expect(repository.update).not.toHaveBeenCalled();
    expect(result.status).toBe(manual_order_status.VOID);
  });

  it('throws when manual order is missing', async () => {
    const repository = { findByCode: jest.fn().mockResolvedValue(null) };

    await expect(
      new VoidManualOrderUseCase(repository as any).execute(
        'MO404',
        buildActor(),
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
