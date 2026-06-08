import { manual_order_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { SubmitManualOrderUseCase } from '../use-cases/submit-manual-order.use-case';
import { buildActor, buildManualOrder } from './manual-order-test-helpers';

describe('SubmitManualOrderUseCase', () => {
  it('submits a draft manual order with items', async () => {
    const repository = {
      findByCode: jest.fn().mockResolvedValue(buildManualOrder()),
      update: jest
        .fn()
        .mockResolvedValue(
          buildManualOrder({ status: manual_order_status.SUBMITTED }),
        ),
    };

    const result = await new SubmitManualOrderUseCase(
      repository as any,
    ).execute('MO000001', buildActor());

    expect(repository.update).toHaveBeenCalledWith('manual-order-1', {
      status: manual_order_status.SUBMITTED,
      updated_by_id: 'actor-1',
    });
    expect(result.status).toBe(manual_order_status.SUBMITTED);
  });

  it('throws when manual order is missing', async () => {
    const repository = { findByCode: jest.fn().mockResolvedValue(null) };

    await expect(
      new SubmitManualOrderUseCase(repository as any).execute(
        'MO404',
        buildActor(),
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('rejects void or empty manual orders', async () => {
    await expect(
      new SubmitManualOrderUseCase({
        findByCode: jest
          .fn()
          .mockResolvedValue(
            buildManualOrder({ status: manual_order_status.VOID }),
          ),
      } as any).execute('MO000001', buildActor()),
    ).rejects.toBeInstanceOf(BadRequestError);

    await expect(
      new SubmitManualOrderUseCase({
        findByCode: jest
          .fn()
          .mockResolvedValue(buildManualOrder({ items: [] })),
      } as any).execute('MO000001', buildActor()),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
