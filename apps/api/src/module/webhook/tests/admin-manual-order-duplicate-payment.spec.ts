import { payment_method, payment_status } from '@prisma/client';
import { HandleCheckoutSessionCompletedUseCase } from '../use-cases/handle-checkout-session-completed.use-case';
import { HandlePaymentSucceededUseCase } from '../use-cases/handle-payment-succeeded.use-case';

const DUPLICATE_PAYMENT_STATUS = 'DUPLICATE' as payment_status;
const tx = { tx: true };

function makeRepository() {
  return {
    transaction: jest.fn((handler) => handler(tx)),
    findPaymentById: jest.fn(),
    findPaymentByCheckoutSessionId: jest.fn(),
    findPaymentByTransaction: jest.fn(),
    findPaidPaymentForOrder: jest.fn(),
    updatePayment: jest.fn(),
    upsertPaymentByTransaction: jest.fn(),
  };
}

function makeLogger() {
  return {
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  };
}

describe('admin manual order Stripe duplicate payment handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('records checkout.session.completed from a second paid link as duplicate without overwriting the original payment', async () => {
    const repository = makeRepository();
    repository.findPaymentById.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
      status: payment_status.PAID,
      transaction_id: 'pi_first',
    });
    const useCase = new HandleCheckoutSessionCompletedUseCase(
      repository as any,
      makeLogger() as any,
    );

    await useCase.execute({
      id: 'cs_second',
      amount_total: 10500,
      payment_status: 'paid',
      status: 'complete',
      url: 'https://checkout.stripe.test/second',
      expires_at: 1800000000,
      payment_intent: 'pi_second',
      metadata: {
        source: 'admin_manual_order',
        order_id: 'order-1',
        order_code: 'ORD-001',
        payment_id: 'payment-1',
      },
    } as any);

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(repository.upsertPaymentByTransaction).toHaveBeenCalledWith(
      'pi_second',
      expect.objectContaining({
        order_id: 'order-1',
        status: DUPLICATE_PAYMENT_STATUS,
        payment_method: payment_method.STRIPE,
        transaction_id: 'pi_second',
        checkout_session_id: 'cs_second',
      }),
      expect.objectContaining({
        status: DUPLICATE_PAYMENT_STATUS,
        checkout_session_id: 'cs_second',
      }),
      tx,
    );
  });

  it('records checkout.session.completed from a stale active link as duplicate before any payment is accepted', async () => {
    const repository = makeRepository();
    repository.findPaymentById.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
      status: payment_status.PENDING,
      transaction_id: null,
      checkout_session_id: 'cs_current',
    });
    const useCase = new HandleCheckoutSessionCompletedUseCase(
      repository as any,
      makeLogger() as any,
    );

    await useCase.execute({
      id: 'cs_stale',
      amount_total: 10500,
      payment_status: 'paid',
      status: 'complete',
      url: 'https://checkout.stripe.test/stale',
      expires_at: 1800000000,
      payment_intent: 'pi_stale',
      metadata: {
        source: 'admin_manual_order',
        order_id: 'order-1',
        order_code: 'ORD-001',
        payment_id: 'payment-1',
      },
    } as any);

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(repository.upsertPaymentByTransaction).toHaveBeenCalledWith(
      'pi_stale',
      expect.objectContaining({
        order_id: 'order-1',
        status: DUPLICATE_PAYMENT_STATUS,
        payment_method: payment_method.STRIPE,
        transaction_id: 'pi_stale',
        checkout_session_id: 'cs_stale',
      }),
      expect.objectContaining({
        status: DUPLICATE_PAYMENT_STATUS,
        checkout_session_id: 'cs_stale',
      }),
      tx,
    );
  });

  it('leaves admin manual payment_intent.succeeded for checkout.session.completed reconciliation', async () => {
    const repository = makeRepository();
    const fulfillPaidOrderUseCase = { execute: jest.fn() };
    const logger = makeLogger();
    const useCase = new HandlePaymentSucceededUseCase(
      repository as any,
      fulfillPaidOrderUseCase as any,
      { execute: jest.fn() } as any,
      { awardOrderPoints: jest.fn() } as any,
      { sendOrderConfirmation: jest.fn() } as any,
      logger as any,
    );

    await useCase.execute({
      id: 'pi_second',
      amount: 10500,
      client_secret: 'secret',
      metadata: {
        source: 'admin_manual_order',
        order_id: 'order-1',
        order_code: 'ORD-001',
        payment_id: 'payment-1',
      },
    } as any);

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(repository.upsertPaymentByTransaction).not.toHaveBeenCalled();
    expect(fulfillPaidOrderUseCase.execute).not.toHaveBeenCalled();
    expect(logger.debug).toHaveBeenCalled();
  });
});
