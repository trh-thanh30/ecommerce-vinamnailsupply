import { order_status, payment_method, payment_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { UpdateOrderPaymentUseCase } from '../use-cases/update-order-payment.use-case';

const tx = { tx: true };

function buildRepository(overrides: Record<string, unknown> = {}) {
  return {
    transaction: jest.fn((callback) => callback(tx)),
    findForPayment: jest.fn().mockResolvedValue({
      id: 'order-id',
      order_code: 'ORD-001',
      status: order_status.PENDING,
      total_amount: 52,
      payments: [],
    }),
    createPayment: jest.fn().mockResolvedValue({ id: 'payment-id' }),
    updatePayment: jest.fn(),
    findDetailsByCode: jest.fn().mockResolvedValue({ order_code: 'ORD-001' }),
    ...overrides,
  };
}

function buildInvoiceNumberAllocator() {
  return {
    lockOrderForInvoiceWithTransaction: jest.fn().mockResolvedValue({
      id: 'order-id',
      status: order_status.PENDING,
      invoice_number: null,
      invoice_issued_at: null,
    }),
    issueForOrderWithTransaction: jest.fn().mockResolvedValue(undefined),
  };
}

function buildCheckoutSessionService() {
  return {
    invalidateForManualSettlement: jest.fn().mockResolvedValue({
      checkout_session_id: null,
      payment_link_url: null,
      payment_link_expires_at: null,
      payment_link_generated_at: null,
    }),
  };
}

describe('UpdateOrderPaymentUseCase', () => {
  it('creates a payment when the order has no payment yet', async () => {
    const repository = buildRepository();
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new UpdateOrderPaymentUseCase(
      repository as any,
      invoiceNumberAllocator as any,
      buildCheckoutSessionService() as any,
    );

    await useCase.byCode('ORD-001', {
      payment_status: payment_status.PAID,
      payment_method: payment_method.CASH_ON_DELIVERY,
      transaction_id: 'cash-001',
      paid_at: '2026-06-13T10:00:00.000Z',
    });

    expect(repository.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        order_id: 'order-id',
        status: payment_status.PAID,
        payment_method: payment_method.CASH_ON_DELIVERY,
        amount: 52,
        transaction_id: 'cash-001',
        paid_at: new Date('2026-06-13T10:00:00.000Z'),
      }),
      tx,
    );
    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(
      invoiceNumberAllocator.lockOrderForInvoiceWithTransaction,
    ).toHaveBeenCalledWith('order-id', tx);
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('order-id', tx);
  });

  it('records a late paid payment without issuing an invoice for a cancelled order', async () => {
    const repository = buildRepository({
      findForPayment: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-001',
        status: order_status.CANCELLED,
        total_amount: 52,
        payments: [],
      }),
    });
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    invoiceNumberAllocator.lockOrderForInvoiceWithTransaction.mockResolvedValue(
      {
        id: 'order-id',
        status: order_status.CANCELLED,
        invoice_number: null,
        invoice_issued_at: null,
      },
    );
    const useCase = new UpdateOrderPaymentUseCase(
      repository as any,
      invoiceNumberAllocator as any,
      buildCheckoutSessionService() as any,
    );

    await useCase.byCode('ORD-001', {
      payment_status: payment_status.PAID,
    });

    expect(repository.createPayment).toHaveBeenCalled();
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('updates the latest payment when one already exists', async () => {
    const repository = buildRepository({
      findForPayment: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-001',
        total_amount: 52,
        payments: [
          {
            id: 'latest-payment-id',
            payment_method: payment_method.BANK_TRANSFER,
          },
        ],
      }),
    });
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new UpdateOrderPaymentUseCase(
      repository as any,
      invoiceNumberAllocator as any,
      buildCheckoutSessionService() as any,
    );

    await useCase.byCode('ORD-001', {
      payment_status: payment_status.FAILED,
    });

    expect(repository.updatePayment).toHaveBeenCalledWith(
      'latest-payment-id',
      expect.objectContaining({
        status: payment_status.FAILED,
        payment_method: payment_method.BANK_TRANSFER,
        transaction_id: null,
        paid_at: null,
      }),
      tx,
    );
    expect(repository.createPayment).not.toHaveBeenCalled();
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('settles an under-allocated paid payment to the full order total', async () => {
    const repository = buildRepository({
      findForPayment: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-001',
        status: order_status.PENDING,
        total_amount: 62,
        payments: [
          {
            id: 'partial-payment-id',
            status: payment_status.PAID,
            amount: 53,
            payment_method: payment_method.CASH_ON_DELIVERY,
          },
        ],
      }),
    });
    const useCase = new UpdateOrderPaymentUseCase(
      repository as any,
      buildInvoiceNumberAllocator() as any,
      buildCheckoutSessionService() as any,
    );

    await useCase.byCode('ORD-001', {
      payment_status: payment_status.PAID,
      paid_at: '2026-08-23T10:00:00.000Z',
    });

    expect(repository.updatePayment).toHaveBeenCalledWith(
      'partial-payment-id',
      expect.objectContaining({
        status: payment_status.PAID,
        amount: 62,
        paid_at: new Date('2026-08-23T10:00:00.000Z'),
      }),
      tx,
    );
  });

  it('invalidates an active Stripe link before manually marking its payment paid', async () => {
    const repository = buildRepository({
      findForPayment: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-001',
        status: order_status.PENDING,
        total_amount: 52,
        payments: [
          {
            id: 'stripe-payment-id',
            status: payment_status.PENDING,
            amount: 52,
            payment_method: payment_method.STRIPE,
            checkout_session_id: 'cs_open',
            payment_link_url: 'https://checkout.stripe.test/open',
            gateway_data: { provider: 'stripe' },
          },
        ],
      }),
    });
    const checkoutSessionService = buildCheckoutSessionService();
    const useCase = new UpdateOrderPaymentUseCase(
      repository as any,
      buildInvoiceNumberAllocator() as any,
      checkoutSessionService as any,
    );

    await useCase.byCode('ORD-001', {
      payment_status: payment_status.PAID,
    });

    expect(
      checkoutSessionService.invalidateForManualSettlement,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ checkout_session_id: 'cs_open' }),
    );
    expect(repository.updatePayment).toHaveBeenCalledWith(
      'stripe-payment-id',
      expect.objectContaining({
        status: payment_status.PAID,
        checkout_session_id: null,
        payment_link_url: null,
      }),
      tx,
    );
  });

  it('rejects missing orders', async () => {
    const repository = buildRepository({
      findForPayment: jest.fn().mockResolvedValue(null),
    });
    const useCase = new UpdateOrderPaymentUseCase(
      repository as any,
      buildInvoiceNumberAllocator() as any,
      buildCheckoutSessionService() as any,
    );

    await expect(
      useCase.byCode('ORD-404', {
        payment_status: payment_status.PAID,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('rejects updates to a mixed payment group', async () => {
    const repository = buildRepository({
      findForPayment: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-001',
        total_amount: 52,
        payments: [
          { id: 'cash', group_ref: 'mixed-1' },
          { id: 'card', group_ref: 'mixed-1' },
        ],
      }),
    });
    const useCase = new UpdateOrderPaymentUseCase(
      repository as any,
      buildInvoiceNumberAllocator() as any,
      buildCheckoutSessionService() as any,
    );

    await expect(
      useCase.byCode('ORD-001', { payment_status: payment_status.PAID }),
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(repository.updatePayment).not.toHaveBeenCalled();
  });
});
