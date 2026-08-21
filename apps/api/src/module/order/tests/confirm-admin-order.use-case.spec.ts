import {
  Prisma,
  order_status,
  payment_method,
  payment_status,
} from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { ConfirmAdminOrderUseCase } from '../use-cases/confirm-admin-order.use-case';
import { ProcessAdminOrderStockUseCase } from '../use-cases/process-admin-order-stock.use-case';

const tx = { tx: true };

function buildOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-id',
    order_code: 'ORD-ADMIN-001',
    status: order_status.CONFIRMED,
    created_by_id: 'staff-id',
    total_amount: new Prisma.Decimal(100),
    payments: [],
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
    ...overrides,
  };
}

function buildRepository(overrides: Record<string, unknown> = {}) {
  return {
    transaction: jest.fn((callback) => callback(tx)),
    findForConfirmation: jest.fn().mockResolvedValue(buildOrder()),
    createPayment: jest.fn(),
    updatePayment: jest.fn(),
    updateByCode: jest.fn(),
    findDetailsByCode: jest
      .fn()
      .mockResolvedValue({ order_code: 'ORD-ADMIN-001' }),
    findInventoryForOrderItem: jest.fn().mockResolvedValue({
      id: 'inventory-id',
      product_id: 'product-id',
      variant_id: null,
      quantity: 10,
      is_tracking: true,
    }),
    decrementInventoryQuantityIfAvailable: jest.fn().mockResolvedValue({
      id: 'inventory-id',
      product_id: 'product-id',
      variant_id: null,
      quantity: 8,
    }),
    findInventoryById: jest.fn().mockResolvedValue({
      id: 'inventory-id',
      quantity: 10,
    }),
    decrementProductQuantity: jest.fn(),
    decrementVariantQuantity: jest.fn(),
    createInventoryLog: jest.fn(),
    incrementProductSoldCount: jest.fn(),
    incrementComboSoldCount: jest.fn(),
    ...overrides,
  };
}

function buildInvoiceNumberAllocator() {
  return {
    lockOrderForInvoiceWithTransaction: jest.fn().mockResolvedValue({
      id: 'order-id',
      invoice_number: null,
      invoice_issued_at: null,
      status: order_status.PENDING,
    }),
    issueForOrderWithTransaction: jest.fn().mockResolvedValue(undefined),
  };
}

describe('ConfirmAdminOrderUseCase', () => {
  it('confirms payment and processes stock when moving into processing', async () => {
    const repository = buildRepository();
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new ConfirmAdminOrderUseCase(
      repository as never,
      new ProcessAdminOrderStockUseCase(
        repository as never,
        repository as never,
      ),
      invoiceNumberAllocator as never,
    );

    await useCase.execute('ORD-ADMIN-001', {
      order_status: order_status.PROCESSING,
      payment_status: payment_status.PAID,
      payment_method: payment_method.BANK_TRANSFER,
    });

    expect(repository.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        order_id: 'order-id',
        status: payment_status.PAID,
        payment_method: payment_method.BANK_TRANSFER,
      }),
      tx,
    );
    expect(
      repository.decrementInventoryQuantityIfAvailable,
    ).toHaveBeenCalledWith('inventory-id', 2, tx);
    expect(repository.decrementProductQuantity).toHaveBeenCalledWith(
      'product-id',
      2,
      tx,
    );
    expect(repository.createInventoryLog).toHaveBeenCalledWith(
      expect.objectContaining({
        inventory_id: 'inventory-id',
        quantity: -2,
        before_qty: 10,
        after_qty: 8,
      }),
      tx,
    );
    expect(repository.incrementProductSoldCount).toHaveBeenCalledWith(
      'product-id',
      2,
      tx,
    );
    expect(repository.updateByCode).toHaveBeenCalledWith(
      'ORD-ADMIN-001',
      expect.objectContaining({ status: order_status.PROCESSING }),
      tx,
    );
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('order-id', tx);
  });

  it('does not process stock again for orders already past processing', async () => {
    const repository = buildRepository({
      findForConfirmation: jest.fn().mockResolvedValue(
        buildOrder({
          status: order_status.PROCESSING,
          payments: [{ id: 'payment-id' }],
        }),
      ),
    });
    const useCase = new ConfirmAdminOrderUseCase(
      repository as any,
      new ProcessAdminOrderStockUseCase(repository as any, repository as any),
      buildInvoiceNumberAllocator() as any,
    );

    await useCase.execute('ORD-ADMIN-001', {
      order_status: order_status.SHIPPING,
      payment_status: payment_status.PAID,
      payment_method: payment_method.CASH_ON_DELIVERY,
    });

    expect(repository.updatePayment).toHaveBeenCalledWith(
      'payment-id',
      expect.objectContaining({ status: payment_status.PAID }),
      tx,
    );
    expect(
      repository.decrementInventoryQuantityIfAvailable,
    ).not.toHaveBeenCalled();
    expect(repository.incrementProductSoldCount).not.toHaveBeenCalled();
  });

  it('does not issue an invoice when a pending COD admin order is only confirmed', async () => {
    const repository = buildRepository({
      findForConfirmation: jest.fn().mockResolvedValue(
        buildOrder({
          status: order_status.PENDING,
          payments: [
            {
              id: 'payment-id',
              status: payment_status.PENDING,
              payment_method: payment_method.CASH_ON_DELIVERY,
            },
          ],
        }),
      ),
    });
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new ConfirmAdminOrderUseCase(
      repository as any,
      new ProcessAdminOrderStockUseCase(repository as any, repository as any),
      invoiceNumberAllocator as any,
    );

    await useCase.execute('ORD-ADMIN-001', {
      order_status: order_status.CONFIRMED,
      payment_status: payment_status.PENDING,
      payment_method: payment_method.CASH_ON_DELIVERY,
    });

    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('does not revive or issue an invoice for a cancelled admin order', async () => {
    const repository = buildRepository({
      findForConfirmation: jest.fn().mockResolvedValue(
        buildOrder({
          status: order_status.CANCELLED,
          payments: [
            {
              id: 'payment-id',
              status: payment_status.PENDING,
              payment_method: payment_method.BANK_TRANSFER,
            },
          ],
        }),
      ),
    });
    const invoiceNumberAllocator = buildInvoiceNumberAllocator();
    const useCase = new ConfirmAdminOrderUseCase(
      repository as never,
      new ProcessAdminOrderStockUseCase(
        repository as never,
        repository as never,
      ),
      invoiceNumberAllocator as never,
    );

    await expect(
      useCase.execute('ORD-ADMIN-001', {
        order_status: order_status.PROCESSING,
        payment_status: payment_status.PAID,
        payment_method: payment_method.BANK_TRANSFER,
      }),
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(repository.updateByCode).not.toHaveBeenCalled();
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('rejects processing when tracked inventory is insufficient', async () => {
    const repository = buildRepository({
      findInventoryForOrderItem: jest.fn().mockResolvedValue({
        id: 'inventory-id',
        product_id: 'product-id',
        variant_id: null,
        quantity: 1,
        is_tracking: true,
      }),
      decrementInventoryQuantityIfAvailable: jest.fn().mockResolvedValue(null),
      findInventoryById: jest.fn().mockResolvedValue({
        id: 'inventory-id',
        quantity: 1,
      }),
    });
    const useCase = new ConfirmAdminOrderUseCase(
      repository as any,
      new ProcessAdminOrderStockUseCase(repository as any, repository as any),
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.execute('ORD-ADMIN-001', {
        order_status: order_status.PROCESSING,
        payment_status: payment_status.PENDING,
        payment_method: payment_method.CASH_ON_DELIVERY,
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it('rejects shipping unpaid non-COD admin orders', async () => {
    const repository = buildRepository({
      findForConfirmation: jest.fn().mockResolvedValue(
        buildOrder({
          status: order_status.PROCESSING,
          payments: [{ id: 'payment-id' }],
        }),
      ),
    });
    const useCase = new ConfirmAdminOrderUseCase(
      repository as any,
      new ProcessAdminOrderStockUseCase(repository as any, repository as any),
      buildInvoiceNumberAllocator() as any,
    );

    await expect(
      useCase.execute('ORD-ADMIN-001', {
        order_status: order_status.SHIPPING,
        payment_status: payment_status.PENDING,
        payment_method: payment_method.STRIPE,
      }),
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(repository.updatePayment).not.toHaveBeenCalled();
    expect(repository.updateByCode).not.toHaveBeenCalled();
  });
});
