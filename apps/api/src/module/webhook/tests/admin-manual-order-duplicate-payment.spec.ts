import { order_status, payment_method, payment_status } from '@prisma/client';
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

function makeInvoiceNumberAllocator() {
  return {
    lockOrderForInvoiceWithTransaction: jest.fn().mockResolvedValue({
      id: 'order-1',
      status: order_status.PROCESSING,
      invoice_number: null,
      invoice_issued_at: null,
      total_amount: 105,
    }),
    issueForOrderWithTransaction: jest.fn().mockResolvedValue(undefined),
  };
}

function makeOrderNotificationService() {
  return {
    sendAdminOrderPaymentReceived: jest.fn().mockResolvedValue(undefined),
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
      makeInvoiceNumberAllocator() as any,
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
    const invoiceNumberAllocator = makeInvoiceNumberAllocator();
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
      invoiceNumberAllocator as any,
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
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('rejects a stale payment link whose amount differs from the edited order total', async () => {
    const repository = makeRepository();
    const invoiceNumberAllocator = makeInvoiceNumberAllocator();
    invoiceNumberAllocator.lockOrderForInvoiceWithTransaction.mockResolvedValue(
      {
        id: 'order-1',
        status: order_status.PROCESSING,
        invoice_number: null,
        invoice_issued_at: null,
        total_amount: 125,
      },
    );
    repository.findPaymentById.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
      status: payment_status.PENDING,
      transaction_id: null,
      checkout_session_id: 'cs_old_amount',
    });
    const useCase = new HandleCheckoutSessionCompletedUseCase(
      repository as any,
      makeLogger() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute({
      id: 'cs_old_amount',
      amount_total: 10500,
      payment_status: 'paid',
      status: 'complete',
      payment_intent: 'pi_old_amount',
      metadata: {
        source: 'admin_manual_order',
        order_id: 'order-1',
        payment_id: 'payment-1',
      },
    } as any);

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(repository.upsertPaymentByTransaction).toHaveBeenCalledWith(
      'pi_old_amount',
      expect.objectContaining({
        order_id: 'order-1',
        status: DUPLICATE_PAYMENT_STATUS,
        amount: 105,
      }),
      expect.objectContaining({ status: DUPLICATE_PAYMENT_STATUS }),
      tx,
    );
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('rejects an invalidated Stripe session even when the order total returns to the old amount', async () => {
    const repository = makeRepository();
    const invoiceNumberAllocator = makeInvoiceNumberAllocator();
    repository.findPaymentById.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
      status: payment_status.PENDING,
      transaction_id: null,
      checkout_session_id: null,
    });
    const useCase = new HandleCheckoutSessionCompletedUseCase(
      repository as any,
      makeLogger() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute({
      id: 'cs_invalidated',
      amount_total: 10500,
      payment_status: 'paid',
      status: 'complete',
      payment_intent: 'pi_invalidated',
      metadata: {
        source: 'admin_manual_order',
        order_id: 'order-1',
        payment_id: 'payment-1',
      },
    } as any);

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(repository.upsertPaymentByTransaction).toHaveBeenCalledWith(
      'pi_invalidated',
      expect.objectContaining({
        order_id: 'order-1',
        status: DUPLICATE_PAYMENT_STATUS,
      }),
      expect.objectContaining({ status: DUPLICATE_PAYMENT_STATUS }),
      tx,
    );
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('issues an invoice when the active admin Stripe payment is accepted', async () => {
    const repository = makeRepository();
    repository.findPaymentById.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
      status: payment_status.PENDING,
      transaction_id: null,
      checkout_session_id: 'cs_current',
    });
    repository.findPaidPaymentForOrder.mockResolvedValue(null);
    const invoiceNumberAllocator = makeInvoiceNumberAllocator();
    const orderNotificationService = makeOrderNotificationService();
    const useCase = new HandleCheckoutSessionCompletedUseCase(
      repository as any,
      makeLogger() as any,
      invoiceNumberAllocator as any,
      orderNotificationService as any,
    );

    await useCase.execute({
      id: 'cs_current',
      amount_total: 10500,
      payment_status: 'paid',
      status: 'complete',
      payment_intent: 'pi_current',
      metadata: {
        source: 'admin_manual_order',
        order_id: 'order-1',
        payment_id: 'payment-1',
      },
    } as any);

    expect(repository.updatePayment).toHaveBeenCalledWith(
      'payment-1',
      expect.objectContaining({ status: payment_status.PAID }),
      tx,
    );
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('order-1', tx);
    expect(
      orderNotificationService.sendAdminOrderPaymentReceived,
    ).toHaveBeenCalledWith('order-1', 'cs_current');
  });

  it('does not send a receipt email when Stripe replays an already-paid Checkout Session', async () => {
    const repository = makeRepository();
    repository.findPaymentById.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
      status: payment_status.PAID,
      transaction_id: 'pi_current',
      checkout_session_id: 'cs_current',
    });
    const orderNotificationService = makeOrderNotificationService();
    const useCase = new HandleCheckoutSessionCompletedUseCase(
      repository as any,
      makeLogger() as any,
      makeInvoiceNumberAllocator() as any,
      orderNotificationService as any,
    );

    await useCase.execute({
      id: 'cs_current',
      amount_total: 10500,
      payment_status: 'paid',
      status: 'complete',
      payment_intent: 'pi_current',
      metadata: {
        source: 'admin_manual_order',
        order_id: 'order-1',
        payment_id: 'payment-1',
      },
    } as any);

    expect(
      orderNotificationService.sendAdminOrderPaymentReceived,
    ).not.toHaveBeenCalled();
  });

  it('does not mark payment paid or issue an invoice for an unpaid Checkout Session', async () => {
    const repository = makeRepository();
    const invoiceNumberAllocator = makeInvoiceNumberAllocator();
    const useCase = new HandleCheckoutSessionCompletedUseCase(
      repository as any,
      makeLogger() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute({
      id: 'cs_unpaid',
      amount_total: 10500,
      payment_status: 'unpaid',
      status: 'complete',
      payment_intent: 'pi_unpaid',
      metadata: {
        source: 'admin_manual_order',
        order_id: 'order-1',
        payment_id: 'payment-1',
      },
    } as any);

    expect(repository.transaction).not.toHaveBeenCalled();
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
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
      makeInvoiceNumberAllocator() as any,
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

  it('issues an invoice in the same transaction as a successful customer payment', async () => {
    const repository = makeRepository();
    repository.findPaymentByTransaction.mockResolvedValue(null);
    repository.findPaidPaymentForOrder.mockResolvedValue(null);
    const invoiceNumberAllocator = makeInvoiceNumberAllocator();
    const fulfillPaidOrderUseCase = { execute: jest.fn() };
    const useCase = new HandlePaymentSucceededUseCase(
      repository as any,
      fulfillPaidOrderUseCase as any,
      { execute: jest.fn() } as any,
      {
        redeemPointsForCheckout: jest.fn(),
        awardOrderPoints: jest.fn(),
      } as any,
      { sendOrderConfirmation: jest.fn() } as any,
      makeLogger() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute({
      id: 'pi_customer',
      amount: 10500,
      client_secret: 'secret',
      metadata: { order_id: 'order-1', customer_id: 'customer-1' },
    } as any);

    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('order-1', tx);
    expect(fulfillPaidOrderUseCase.execute).toHaveBeenCalledWith(
      'order-1',
      'customer-1',
      tx,
    );
  });

  it('records a delayed successful payment without issuing or fulfilling a cancelled order', async () => {
    const repository = makeRepository();
    repository.findPaymentByTransaction.mockResolvedValue(null);
    repository.findPaidPaymentForOrder.mockResolvedValue(null);
    const invoiceNumberAllocator = makeInvoiceNumberAllocator();
    invoiceNumberAllocator.lockOrderForInvoiceWithTransaction.mockResolvedValue(
      {
        id: 'order-1',
        status: order_status.CANCELLED,
        invoice_number: null,
        invoice_issued_at: null,
      },
    );
    const fulfillPaidOrderUseCase = { execute: jest.fn() };
    const notificationService = { sendOrderConfirmation: jest.fn() };
    const useCase = new HandlePaymentSucceededUseCase(
      repository as any,
      fulfillPaidOrderUseCase as any,
      { execute: jest.fn() } as any,
      {
        redeemPointsForCheckout: jest.fn(),
        awardOrderPoints: jest.fn(),
      } as any,
      notificationService as any,
      makeLogger() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute({
      id: 'pi_late',
      amount: 10500,
      client_secret: 'secret',
      metadata: { order_id: 'order-1', customer_id: 'customer-1' },
    } as any);

    expect(repository.upsertPaymentByTransaction).toHaveBeenCalled();
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
    expect(fulfillPaidOrderUseCase.execute).not.toHaveBeenCalled();
    expect(notificationService.sendOrderConfirmation).not.toHaveBeenCalled();
  });

  it('repairs a missing invoice when a paid webhook is delivered again', async () => {
    const repository = makeRepository();
    repository.findPaymentByTransaction.mockResolvedValue({
      id: 'payment-1',
      status: payment_status.PAID,
    });
    const invoiceNumberAllocator = makeInvoiceNumberAllocator();
    const fulfillPaidOrderUseCase = { execute: jest.fn() };
    const useCase = new HandlePaymentSucceededUseCase(
      repository as any,
      fulfillPaidOrderUseCase as any,
      { execute: jest.fn() } as any,
      { awardOrderPoints: jest.fn() } as any,
      { sendOrderConfirmation: jest.fn() } as any,
      makeLogger() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.execute({
      id: 'pi_customer',
      amount: 10500,
      metadata: { order_id: 'order-1' },
    } as any);

    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('order-1', tx);
    expect(fulfillPaidOrderUseCase.execute).not.toHaveBeenCalled();
  });
});
