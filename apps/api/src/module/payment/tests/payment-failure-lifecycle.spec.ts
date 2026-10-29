import { order_status, payment_status } from '@prisma/client';
import { PaymentRepository } from '../repositories/payment.repository';
import { HandlePaymentFailedUseCase } from '../../webhook/use-cases/handle-payment-failed.use-case';

const tx = { tx: true };

describe('customer card payment failure lifecycle', () => {
  it('records the failed attempt without cancelling the retryable order', async () => {
    const repository = {
      transaction: jest.fn((handler) => handler(tx)),
      upsertPaymentByTransaction: jest.fn(),
      cancelPendingOrderAfterPaymentInitializationFailure: jest.fn(),
    };
    const logger = {
      log: jest.fn(),
      error: jest.fn(),
    };
    const useCase = new HandlePaymentFailedUseCase(
      repository as never,
      logger as never,
    );

    await useCase.execute({
      id: 'pi_retryable',
      amount: 10_500,
      client_secret: 'secret',
      metadata: { order_id: 'order-1', customer_id: 'customer-1' },
    } as never);

    expect(repository.upsertPaymentByTransaction).toHaveBeenCalledWith(
      'pi_retryable',
      expect.objectContaining({
        order_id: 'order-1',
        status: payment_status.FAILED,
      }),
      expect.objectContaining({ status: payment_status.FAILED }),
      tx,
    );
    expect(
      repository.cancelPendingOrderAfterPaymentInitializationFailure,
    ).not.toHaveBeenCalled();
  });

  it('releases coupons only after atomically cancelling a pending order', async () => {
    const prisma = {};
    const repository = new PaymentRepository(prisma as never);
    const client = {
      order: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      couponUsage: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ id: 'usage-1', coupon_id: 'coupon-1' }]),
        deleteMany: jest.fn(),
      },
      coupon: {
        updateMany: jest.fn(),
      },
    };

    await repository.cancelPendingOrderAfterPaymentInitializationFailure(
      'order-1',
      'Card payment initialization failed',
      client as never,
    );

    expect(client.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-1', status: order_status.PENDING },
      data: {
        status: order_status.CANCELLED,
        cancel_reason: 'Card payment initialization failed',
      },
    });
    expect(client.couponUsage.deleteMany).toHaveBeenCalledWith({
      where: { order_id: 'order-1' },
    });
    expect(client.coupon.updateMany).toHaveBeenCalledTimes(1);
  });

  it('does not release coupons when another transaction already changed the order', async () => {
    const repository = new PaymentRepository({} as never);
    const client = {
      order: {
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      couponUsage: {
        findMany: jest.fn(),
        deleteMany: jest.fn(),
      },
      coupon: {
        updateMany: jest.fn(),
      },
    };

    await repository.cancelPendingOrderAfterPaymentInitializationFailure(
      'order-1',
      'Card payment initialization failed',
      client as never,
    );

    expect(client.couponUsage.findMany).not.toHaveBeenCalled();
    expect(client.couponUsage.deleteMany).not.toHaveBeenCalled();
    expect(client.coupon.updateMany).not.toHaveBeenCalled();
  });
});
