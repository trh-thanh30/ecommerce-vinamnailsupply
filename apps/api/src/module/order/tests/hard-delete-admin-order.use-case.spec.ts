import { order_status, payment_method, payment_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { HardDeleteAdminOrderUseCase } from '../use-cases/hard-delete-admin-order.use-case';

const tx = { transaction: true };

function buildOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-id',
    order_code: 'ORD000002',
    status: order_status.PENDING,
    total_amount: '17.00',
    payments: [
      {
        payment_method: payment_method.CARD,
        status: payment_status.FAILED,
        amount: '17.00',
        group_ref: null,
      },
    ],
    ...overrides,
  };
}

function buildRepository(order: ReturnType<typeof buildOrder> | null) {
  return {
    transaction: jest.fn((callback) => callback(tx)),
    findHardDeleteContextByCode: jest.fn().mockResolvedValue(order),
    unlinkOrderItemReviews: jest.fn().mockResolvedValue({ count: 0 }),
    hardDeleteById: jest.fn().mockResolvedValue(undefined),
  };
}

describe('HardDeleteAdminOrderUseCase', () => {
  it('hard deletes a cancelled order even when its payment was paid', async () => {
    const repository = buildRepository(
      buildOrder({
        status: order_status.CANCELLED,
        payments: [
          {
            payment_method: payment_method.CARD,
            status: payment_status.PAID,
            amount: '17.00',
            group_ref: null,
          },
        ],
      }),
    );
    const useCase = new HardDeleteAdminOrderUseCase(repository as never);

    await expect(useCase.execute('ORD000002')).resolves.toBeUndefined();

    expect(repository.unlinkOrderItemReviews).toHaveBeenCalledWith(
      'order-id',
      tx,
    );
    expect(repository.hardDeleteById).toHaveBeenCalledWith('order-id', tx);
    expect(
      repository.unlinkOrderItemReviews.mock.invocationCallOrder[0],
    ).toBeLessThan(repository.hardDeleteById.mock.invocationCallOrder[0]);
  });

  it('hard deletes an order whose effective payment status is failed', async () => {
    const repository = buildRepository(buildOrder());
    const useCase = new HardDeleteAdminOrderUseCase(repository as never);

    await expect(useCase.execute('ORD000002')).resolves.toBeUndefined();

    expect(repository.hardDeleteById).toHaveBeenCalledWith('order-id', tx);
  });

  it('does not treat an old failed attempt as a failed order', async () => {
    const repository = buildRepository(
      buildOrder({
        payments: [
          {
            payment_method: payment_method.CARD,
            status: payment_status.PAID,
            amount: '17.00',
            group_ref: null,
          },
          {
            payment_method: payment_method.CARD,
            status: payment_status.FAILED,
            amount: '17.00',
            group_ref: null,
          },
        ],
      }),
    );
    const useCase = new HardDeleteAdminOrderUseCase(repository as never);

    await expect(useCase.execute('ORD000002')).rejects.toMatchObject({
      code: 'ORDER_HARD_DELETE_NOT_ALLOWED',
    } satisfies Partial<BadRequestError>);
    expect(repository.hardDeleteById).not.toHaveBeenCalled();
  });

  it('rejects an active order that is neither cancelled nor failed', async () => {
    const repository = buildRepository(
      buildOrder({
        status: order_status.PROCESSING,
        payments: [
          {
            payment_method: payment_method.CARD,
            status: payment_status.PAID,
            amount: '17.00',
            group_ref: null,
          },
        ],
      }),
    );
    const useCase = new HardDeleteAdminOrderUseCase(repository as never);

    await expect(useCase.execute('ORD000002')).rejects.toMatchObject({
      code: 'ORDER_HARD_DELETE_NOT_ALLOWED',
      details: {
        orderCode: 'ORD000002',
        orderStatus: order_status.PROCESSING,
        paymentStatus: payment_status.PAID,
      },
    } satisfies Partial<BadRequestError>);
    expect(repository.unlinkOrderItemReviews).not.toHaveBeenCalled();
    expect(repository.hardDeleteById).not.toHaveBeenCalled();
  });

  it('returns not found when the order code does not exist', async () => {
    const repository = buildRepository(null);
    const useCase = new HardDeleteAdminOrderUseCase(repository as never);

    await expect(useCase.execute('ORD999999')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(repository.hardDeleteById).not.toHaveBeenCalled();
  });
});
