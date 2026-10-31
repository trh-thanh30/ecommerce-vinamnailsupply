import {
  order_source,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { UpdateOrderStatusUseCase } from '../use-cases/update-order-status.use-case';

const tx = { tx: true };

function buildRepository(overrides: Record<string, unknown> = {}) {
  const adminOrder = {
    id: 'order-id',
    order_code: 'ORD-ADMIN-001',
    source: order_source.ADMIN,
    status: order_status.CONFIRMED,
    created_by_id: 'staff-id',
    items: [
      {
        id: 'item-id',
        product_id: 'product-id',
        variant_id: null,
        combo_id: null,
        name: 'Desk',
        quantity: 2,
      },
    ],
    payments: [],
  };

  return {
    transaction: jest.fn((callback) => callback(tx)),
    findById: jest.fn(),
    findByCode: jest.fn().mockResolvedValue({
      id: 'order-id',
      order_code: 'ORD-ADMIN-001',
      source: order_source.ADMIN,
      status: order_status.CONFIRMED,
      refund_status: 'NONE',
    }),
    adminOrder,
    findForConfirmation: jest.fn().mockResolvedValue(adminOrder),
    findPaymentsByOrderId: jest.fn().mockResolvedValue([]),
    syncItemFulfillmentByOrderStatus: jest.fn().mockResolvedValue(undefined),
    updateById: jest.fn(),
    updateByCode: jest.fn().mockResolvedValue({
      id: 'order-id',
      order_code: 'ORD-ADMIN-001',
      status: order_status.PROCESSING,
    }),
    ...overrides,
  };
}

function buildIncrementSoldCountUseCase() {
  return { execute: jest.fn() };
}

function buildNotificationService() {
  return { sendOrderCancelledNotification: jest.fn() };
}

function buildProcessAdminOrderStockUseCase() {
  return {
    shouldProcess: jest.fn().mockReturnValue(true),
    execute: jest.fn(),
  };
}

function buildInvoiceNumberAllocator() {
  return {
    lockOrderForInvoiceWithTransaction: jest.fn().mockResolvedValue({
      id: 'order-id',
      status: order_status.CONFIRMED,
      invoice_number: null,
      invoice_issued_at: null,
    }),
    issueForOrderWithTransaction: jest.fn().mockResolvedValue(undefined),
  };
}

describe('UpdateOrderStatusUseCase', () => {
  it('synchronizes item fulfillment when updating an order by id', async () => {
    const repository = buildRepository({
      findById: jest.fn().mockResolvedValue({
        id: 'customer-order-id',
        source: order_source.CLIENT,
        status: order_status.SHIPPING,
        refund_status: 'NONE',
      }),
      updateById: jest.fn().mockResolvedValue({
        id: 'customer-order-id',
        status: order_status.DELIVERED,
      }),
    });
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      buildProcessAdminOrderStockUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.byId('customer-order-id', order_status.DELIVERED);

    expect(repository.syncItemFulfillmentByOrderStatus).toHaveBeenCalledWith(
      'customer-order-id',
      order_status.DELIVERED,
      tx,
    );
  });

  it('processes admin order stock when moving into processing', async () => {
    const repository = buildRepository();
    const incrementSoldCountUseCase = buildIncrementSoldCountUseCase();
    const notificationService = buildNotificationService();
    const processAdminOrderStockUseCase = buildProcessAdminOrderStockUseCase();
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      incrementSoldCountUseCase as any,
      notificationService as any,
      processAdminOrderStockUseCase as any,
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.byCode('ORD-ADMIN-001', order_status.PROCESSING);

    expect(repository.findForConfirmation).toHaveBeenCalledWith(
      'ORD-ADMIN-001',
      tx,
    );
    expect(processAdminOrderStockUseCase.shouldProcess).toHaveBeenCalledWith(
      order_status.CONFIRMED,
      order_status.PROCESSING,
    );
    expect(processAdminOrderStockUseCase.execute).toHaveBeenCalledWith(
      repository.adminOrder,
      tx,
    );
    expect(repository.updateByCode).toHaveBeenCalledWith(
      'ORD-ADMIN-001',
      expect.objectContaining({ status: order_status.PROCESSING }),
      tx,
    );
    expect(incrementSoldCountUseCase.execute).not.toHaveBeenCalled();
  });

  it('does not process admin stock again after processing', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        source: order_source.ADMIN,
        status: order_status.PROCESSING,
        refund_status: 'NONE',
      }),
      findForConfirmation: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        status: order_status.PROCESSING,
        items: [],
        payments: [
          {
            status: payment_status.PENDING,
            payment_method: payment_method.CASH_ON_DELIVERY,
          },
        ],
      }),
      updateByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        status: order_status.SHIPPING,
      }),
    });
    const processAdminOrderStockUseCase = buildProcessAdminOrderStockUseCase();
    processAdminOrderStockUseCase.shouldProcess.mockReturnValue(false);
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      processAdminOrderStockUseCase as any,
      invoiceNumberAllocator as any,
    );

    await useCase.byCode('ORD-ADMIN-001', order_status.SHIPPING);

    expect(processAdminOrderStockUseCase.execute).not.toHaveBeenCalled();
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('allows a paid admin order without an address to move to Shipping', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        source: order_source.ADMIN,
        status: order_status.PROCESSING,
        fulfillment_method: 'SHIPPING',
        shipping_address: null,
        zip_code: null,
        refund_status: 'NONE',
      }),
      findForConfirmation: jest.fn().mockResolvedValue({
        id: 'order-id',
        status: order_status.PROCESSING,
        total_amount: 100,
        payments: [
          {
            status: payment_status.PAID,
            payment_method: payment_method.CARD,
            amount: 100,
          },
        ],
        items: [],
      }),
    });
    const processAdminOrderStockUseCase = buildProcessAdminOrderStockUseCase();
    processAdminOrderStockUseCase.shouldProcess.mockReturnValue(false);
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      processAdminOrderStockUseCase as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.byCode('ORD-ADMIN-001', order_status.SHIPPING),
    ).resolves.toBeDefined();
    expect(repository.updateByCode).toHaveBeenCalledWith(
      'ORD-ADMIN-001',
      expect.objectContaining({ status: order_status.SHIPPING }),
      tx,
    );
  });

  it('does not issue an invoice when a customer COD order is only confirmed', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'customer-order-id',
        order_code: 'ORD-COD-001',
        source: order_source.CLIENT,
        status: order_status.PENDING,
        refund_status: 'NONE',
      }),
      findPaymentsByOrderId: jest.fn().mockResolvedValue([
        {
          status: payment_status.PENDING,
          payment_method: payment_method.CASH_ON_DELIVERY,
        },
      ]),
      updateByCode: jest.fn().mockResolvedValue({
        id: 'customer-order-id',
        order_code: 'ORD-COD-001',
        status: order_status.CONFIRMED,
      }),
    });
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      buildProcessAdminOrderStockUseCase() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.byCode('ORD-COD-001', order_status.CONFIRMED);

    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('issues an invoice when a COD order is delivered', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'customer-order-id',
        order_code: 'ORD-COD-001',
        source: order_source.CLIENT,
        status: order_status.SHIPPING,
        refund_status: 'NONE',
      }),
      findPaymentsByOrderId: jest.fn().mockResolvedValue([
        {
          status: payment_status.PENDING,
          payment_method: payment_method.CASH_ON_DELIVERY,
        },
      ]),
      updateByCode: jest.fn().mockResolvedValue({
        id: 'customer-order-id',
        order_code: 'ORD-COD-001',
        status: order_status.DELIVERED,
      }),
    });
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    invoiceNumberAllocator.lockOrderForInvoiceWithTransaction.mockResolvedValue(
      {
        id: 'customer-order-id',
        status: order_status.SHIPPING,
        invoice_number: null,
        invoice_issued_at: null,
      },
    );
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      buildProcessAdminOrderStockUseCase() as any,
      invoiceNumberAllocator as any,
    );

    await useCase.byCode('ORD-COD-001', order_status.DELIVERED);

    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('customer-order-id', tx);
    expect(repository.syncItemFulfillmentByOrderStatus).toHaveBeenCalledWith(
      'customer-order-id',
      order_status.DELIVERED,
      tx,
    );
  });

  it('rejects invalid status transitions', async () => {
    const useCase = new UpdateOrderStatusUseCase(
      buildRepository() as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      buildProcessAdminOrderStockUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.byCode('ORD-ADMIN-001', order_status.DELIVERED),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it('allows cancelling an issued order when no payment was captured', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        source: order_source.ADMIN,
        status: order_status.PROCESSING,
        refund_status: 'NONE',
        invoice_number: 'INV000042',
        total_amount: 100,
      }),
      findForConfirmation: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        status: order_status.PROCESSING,
        items: [],
        payments: [
          {
            status: payment_status.PENDING,
            payment_method: payment_method.CASH_ON_DELIVERY,
            amount: 100,
          },
        ],
      }),
      updateByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        status: order_status.CANCELLED,
      }),
    });
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      buildProcessAdminOrderStockUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.byCode('ORD-ADMIN-001', order_status.CANCELLED),
    ).resolves.toEqual(
      expect.objectContaining({ status: order_status.CANCELLED }),
    );
  });

  it('allows cancelling an order with captured payment without changing payment', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        source: order_source.ADMIN,
        status: order_status.PROCESSING,
        refund_status: 'NONE',
        invoice_number: 'INV000042',
        total_amount: 100,
      }),
      findForConfirmation: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        status: order_status.PROCESSING,
        items: [],
        payments: [
          {
            status: payment_status.PAID,
            payment_method: payment_method.CARD,
            amount: 100,
          },
        ],
      }),
      updateByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        status: order_status.CANCELLED,
      }),
    });
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      buildProcessAdminOrderStockUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.byCode('ORD-ADMIN-001', order_status.CANCELLED),
    ).resolves.toEqual(
      expect.objectContaining({ status: order_status.CANCELLED }),
    );
    expect(repository.updateByCode).toHaveBeenCalled();
  });

  it('restores a cancelled order to the status recorded before cancellation', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        source: order_source.ADMIN,
        status: order_status.CANCELLED,
        refund_status: 'NONE',
        metadata: {
          cancellation: {
            previousStatus: order_status.PROCESSING,
            cancelledAt: '2026-08-20T00:00:00.000Z',
          },
        },
      }),
      findForConfirmation: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        source: order_source.ADMIN,
        status: order_status.CANCELLED,
        refund_status: 'NONE',
        total_amount: 100,
        items: [],
        payments: [],
        metadata: {
          cancellation: {
            previousStatus: order_status.PROCESSING,
            cancelledAt: '2026-08-20T00:00:00.000Z',
          },
        },
      }),
      updateByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        status: order_status.PROCESSING,
      }),
    });
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      buildProcessAdminOrderStockUseCase() as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.byCode('ORD-ADMIN-001', order_status.PROCESSING),
    ).resolves.toEqual(
      expect.objectContaining({ status: order_status.PROCESSING }),
    );
    expect(repository.updateByCode).toHaveBeenCalledWith(
      'ORD-ADMIN-001',
      expect.objectContaining({
        status: order_status.PROCESSING,
        metadata: expect.objectContaining({
          cancellation: expect.objectContaining({
            previousStatus: order_status.PROCESSING,
            restoredAt: expect.any(String),
          }),
        }),
      }),
      tx,
    );
  });

  it('rejects shipping unpaid non-COD admin orders', async () => {
    const repository = buildRepository({
      findByCode: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        source: order_source.ADMIN,
        status: order_status.PROCESSING,
        refund_status: 'NONE',
      }),
      findForConfirmation: jest.fn().mockResolvedValue({
        id: 'order-id',
        order_code: 'ORD-ADMIN-001',
        status: order_status.PROCESSING,
        items: [],
        payments: [
          {
            status: payment_status.PENDING,
            payment_method: payment_method.STRIPE,
          },
        ],
      }),
    });
    const processAdminOrderStockUseCase = buildProcessAdminOrderStockUseCase();
    const useCase = new UpdateOrderStatusUseCase(
      repository as any,
      buildIncrementSoldCountUseCase() as any,
      buildNotificationService() as any,
      processAdminOrderStockUseCase as any,
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.byCode('ORD-ADMIN-001', order_status.SHIPPING),
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(processAdminOrderStockUseCase.execute).not.toHaveBeenCalled();
    expect(repository.updateByCode).not.toHaveBeenCalled();
  });
});
