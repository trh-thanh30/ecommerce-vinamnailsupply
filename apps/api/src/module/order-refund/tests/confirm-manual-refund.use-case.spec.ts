import { order_refund_status, order_refund_type, Prisma } from '@prisma/client';
import { ConfirmManualRefundUseCase } from '../use-cases/confirm-manual-refund.use-case';

const tx = {
  order: {
    findUnique: jest.fn(),
  },
};

function makeRepository(overrides: Record<string, jest.Mock> = {}) {
  return {
    findById: jest.fn(),
    transaction: jest.fn((handler) => handler(tx)),
    completeRefund: jest.fn(),
    markOrderItemRefunded: jest.fn(),
    returnInventoryForItem: jest.fn(),
    markPaymentRefunded: jest.fn(),
    markPaymentPartiallyRefunded: jest.fn(),
    markPaymentGroupRefunded: jest.fn(),
    markPaymentGroupPartiallyRefunded: jest.fn(),
    markOrderFullyRefunded: jest.fn(),
    markOrderPartiallyRefunded: jest.fn(),
    reverseCoupon: jest.fn(),
    reverseLoyalty: jest.fn(),
    ...overrides,
  };
}

function makeUseCase(repository = makeRepository()) {
  const notificationService = {
    sendRefundNotification: jest.fn().mockResolvedValue(undefined),
    sendOrderCancelledNotification: jest.fn().mockResolvedValue(undefined),
  };
  const invoiceNumberAllocator = {
    lockOrderForInvoiceWithTransaction: jest.fn().mockResolvedValue(undefined),
    issueForRefundWithTransaction: jest.fn().mockResolvedValue(undefined),
  };

  return {
    useCase: new ConfirmManualRefundUseCase(
      repository as any,
      notificationService as any,
      invoiceNumberAllocator as any,
    ),
    repository,
    notificationService,
    invoiceNumberAllocator,
  };
}

function makeRefund(overrides: Record<string, unknown> = {}) {
  return {
    id: 'refund-1',
    order_id: 'order-1',
    payment_id: 'payment-1',
    status: order_refund_status.MANUAL_REVIEW,
    refund_type: order_refund_type.FULL,
    reason: 'Out of stock',
    notify_customer: true,
    items: [
      {
        order_item_id: 'item-1',
        quantity: 2,
        refund_amount: new Prisma.Decimal(60),
        return_to_inventory: true,
        restock_quantity: 2,
        order_item: {
          id: 'item-1',
          product_id: 'product-1',
          variant_id: null,
        },
      },
    ],
    ...overrides,
  } as any;
}

describe('ConfirmManualRefundUseCase', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    tx.order.findUnique.mockReset();
  });

  it('completes a full manual refund, refunds items, restores inventory, and reverses benefits', async () => {
    const repository = makeRepository();
    repository.findById.mockResolvedValue(makeRefund());
    tx.order.findUnique.mockResolvedValue({
      id: 'order-1',
      coupon_id: 'coupon-1',
      customer_id: 'customer-1',
      coupon_usages: [{ id: 'coupon-usage-1' }],
    });
    const { useCase, notificationService, invoiceNumberAllocator } =
      makeUseCase(repository);

    await expect(useCase.execute('refund-1', 'admin-1')).resolves.toEqual({
      refund_id: 'refund-1',
      status: order_refund_status.COMPLETED,
    });

    expect(repository.completeRefund).toHaveBeenCalledWith(
      tx,
      'refund-1',
      'admin-1',
    );
    expect(
      invoiceNumberAllocator.issueForRefundWithTransaction,
    ).toHaveBeenCalledWith('order-1', tx);
    expect(repository.markOrderItemRefunded).toHaveBeenCalledWith(
      tx,
      'item-1',
      2,
      new Prisma.Decimal(60),
    );
    expect(repository.returnInventoryForItem).toHaveBeenCalledWith(
      tx,
      'order-1',
      expect.objectContaining({ id: 'item-1' }),
      2,
    );
    expect(repository.markPaymentRefunded).toHaveBeenCalledWith(tx, {
      paymentId: 'payment-1',
      gatewayRef: 'order-1',
    });
    expect(repository.markOrderFullyRefunded).toHaveBeenCalledWith(
      tx,
      'order-1',
      'Out of stock',
    );
    expect(repository.reverseCoupon).toHaveBeenCalledTimes(1);
    expect(repository.reverseLoyalty).toHaveBeenCalledTimes(1);
    expect(notificationService.sendRefundNotification).toHaveBeenCalledWith(
      'refund-1',
    );
    expect(
      notificationService.sendOrderCancelledNotification,
    ).toHaveBeenCalledWith('order-1');
  });

  it('marks payment partially refunded when a partial refund leaves remaining items', async () => {
    const repository = makeRepository();
    repository.findById.mockResolvedValue(
      makeRefund({ refund_type: order_refund_type.PARTIAL }),
    );
    tx.order.findUnique.mockResolvedValue({
      items: [
        { id: 'item-1', quantity: 2, refunded_qty: 2 },
        { id: 'item-2', quantity: 3, refunded_qty: 1 },
      ],
    });
    const { useCase } = makeUseCase(repository);

    await useCase.execute('refund-1', 'admin-1');

    expect(repository.markPaymentPartiallyRefunded).toHaveBeenCalledWith(tx, {
      paymentId: 'payment-1',
      gatewayRef: 'order-1',
    });
    expect(repository.markOrderPartiallyRefunded).toHaveBeenCalledWith(
      tx,
      'order-1',
    );
    expect(repository.markOrderFullyRefunded).not.toHaveBeenCalled();
  });

  it('updates every allocation in a mixed payment group', async () => {
    const repository = makeRepository();
    repository.findById.mockResolvedValue(
      makeRefund({ payment: { id: 'payment-1', group_ref: 'mixed-1' } }),
    );
    tx.order.findUnique.mockResolvedValue({
      id: 'order-1',
      coupon_usages: [],
    });
    const { useCase } = makeUseCase(repository);

    await useCase.execute('refund-1', 'admin-1');

    expect(repository.markPaymentGroupRefunded).toHaveBeenCalledWith(
      tx,
      'mixed-1',
      'order-1',
    );
    expect(repository.markPaymentRefunded).not.toHaveBeenCalled();
  });

  it('marks a partial refund as full when all items are fully refunded after confirmation', async () => {
    const repository = makeRepository();
    repository.findById.mockResolvedValue(
      makeRefund({ refund_type: order_refund_type.PARTIAL }),
    );
    tx.order.findUnique.mockResolvedValue({
      items: [
        { id: 'item-1', quantity: 2, refunded_qty: 2 },
        { id: 'item-2', quantity: 1, refunded_qty: 1 },
      ],
    });
    const { useCase, notificationService } = makeUseCase(repository);

    await useCase.execute('refund-1', 'admin-1');

    expect(repository.markPaymentRefunded).toHaveBeenCalledWith(tx, {
      paymentId: 'payment-1',
      gatewayRef: 'order-1',
    });
    expect(repository.markOrderFullyRefunded).toHaveBeenCalledWith(
      tx,
      'order-1',
      'Out of stock',
    );
    expect(repository.markPaymentPartiallyRefunded).not.toHaveBeenCalled();
    expect(
      notificationService.sendOrderCancelledNotification,
    ).toHaveBeenCalledWith('order-1');
  });

  it('rejects non-manual refund statuses', async () => {
    const repository = makeRepository();
    repository.findById.mockResolvedValue(
      makeRefund({ status: order_refund_status.PROCESSING }),
    );
    const { useCase } = makeUseCase(repository);

    await expect(useCase.execute('refund-1', 'admin-1')).rejects.toThrow(
      'Only MANUAL_REVIEW refunds can be confirmed manually',
    );
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it('does not fail confirmation when notification sending fails', async () => {
    const repository = makeRepository();
    repository.findById.mockResolvedValue(makeRefund());
    tx.order.findUnique.mockResolvedValue(null);
    const { useCase, notificationService } = makeUseCase(repository);
    notificationService.sendRefundNotification.mockRejectedValue(
      new Error('mail failed'),
    );

    await expect(useCase.execute('refund-1', 'admin-1')).resolves.toEqual({
      refund_id: 'refund-1',
      status: order_refund_status.COMPLETED,
    });
  });

  it('does not send notification when notify_customer is false', async () => {
    const repository = makeRepository();
    repository.findById.mockResolvedValue(
      makeRefund({ notify_customer: false }),
    );
    tx.order.findUnique.mockResolvedValue({
      id: 'order-1',
      coupon_id: 'coupon-1',
      customer_id: 'customer-1',
      coupon_usages: [{ id: 'coupon-usage-1' }],
    });
    const { useCase, notificationService } = makeUseCase(repository);

    await useCase.execute('refund-1', 'admin-1');

    expect(notificationService.sendRefundNotification).not.toHaveBeenCalled();
  });
});
