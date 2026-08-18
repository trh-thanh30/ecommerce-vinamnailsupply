import {
  order_refund_status,
  order_refund_summary_status,
  order_refund_type,
  payment_status,
  Prisma,
} from '@prisma/client';
import { HandleRefundSucceededUseCase } from '../use-cases/handle-refund-succeeded.use-case';

const tx = {
  orderRefund: {
    findFirst: jest.fn(),
  },
  order: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

function makeUseCase() {
  const webhookRepository = {
    transaction: jest.fn((handler) => handler(tx)),
    findPaymentByTransaction: jest.fn(),
    updatePayment: jest.fn(),
  };
  const orderNotificationService = {
    sendRefundNotification: jest.fn().mockResolvedValue(undefined),
  };
  const prisma = {
    orderRefund: {
      findUnique: jest.fn().mockResolvedValue({ notify_customer: true }),
    },
  };
  const orderRefundRepository = {
    markOrderItemRefunded: jest.fn(),
    returnInventoryForItem: jest.fn(),
    completeRefund: jest.fn(),
    reverseCoupon: jest.fn(),
    reverseLoyalty: jest.fn(),
  };
  const logger = {
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
  const invoiceNumberAllocator = {
    lockOrderForInvoiceWithTransaction: jest.fn().mockResolvedValue(undefined),
    issueForRefundWithTransaction: jest.fn().mockResolvedValue(undefined),
  };

  return {
    useCase: new HandleRefundSucceededUseCase(
      webhookRepository as any,
      prisma as any,
      orderNotificationService as any,
      orderRefundRepository as any,
      logger as any,
      invoiceNumberAllocator as any,
    ),
    webhookRepository,
    orderNotificationService,
    orderRefundRepository,
    prisma,
    logger,
    invoiceNumberAllocator,
  };
}

function makeCharge(overrides: Record<string, unknown> = {}) {
  return {
    payment_intent: 'pi_123',
    amount: 10000,
    amount_refunded: 3000,
    refunds: {
      data: [{ id: 're_old' }, { id: 're_target' }],
    },
    ...overrides,
  } as any;
}

function makeRefund(overrides: Record<string, unknown> = {}) {
  return {
    id: 'refund-1',
    order_id: 'order-1',
    payment_id: 'payment-1',
    refund_type: order_refund_type.PARTIAL,
    status: order_refund_status.PROCESSING,
    reason: 'Out of stock',
    notify_customer: true,
    items: [
      {
        order_item_id: 'item-1',
        quantity: 1,
        refund_amount: new Prisma.Decimal(30),
        return_to_inventory: true,
        restock_quantity: 1,
        order_item: {
          id: 'item-1',
          product_id: 'product-1',
          variant_id: null,
        },
      },
    ],
    order: {
      id: 'order-1',
      customer_id: 'customer-1',
      coupon_id: null,
      coupon_usages: [],
      items: [{ id: 'item-1', quantity: 2, refunded_qty: 0 }],
    },
    ...overrides,
  } as any;
}

describe('HandleRefundSucceededUseCase', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    tx.orderRefund.findFirst.mockReset();
    tx.order.findUnique.mockReset();
    tx.order.update.mockReset();
  });

  it('matches the processing refund by Stripe refund id and applies refund items', async () => {
    const {
      useCase,
      webhookRepository,
      orderRefundRepository,
      invoiceNumberAllocator,
    } = makeUseCase();
    webhookRepository.findPaymentByTransaction.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
    });
    tx.orderRefund.findFirst.mockResolvedValueOnce(makeRefund());
    tx.order.findUnique.mockResolvedValue({
      items: [{ id: 'item-1', quantity: 2, refunded_qty: 1 }],
    });

    await useCase.execute(makeCharge());

    expect(
      invoiceNumberAllocator.issueForRefundWithTransaction,
    ).toHaveBeenCalledWith('order-1', tx);

    expect(tx.orderRefund.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          stripe_refund_id: { in: ['re_old', 're_target'] },
          status: order_refund_status.PROCESSING,
        }),
      }),
    );
    expect(orderRefundRepository.markOrderItemRefunded).toHaveBeenCalledWith(
      tx,
      'item-1',
      1,
      new Prisma.Decimal(30),
    );
    expect(orderRefundRepository.returnInventoryForItem).toHaveBeenCalledTimes(
      1,
    );
    expect(orderRefundRepository.completeRefund).toHaveBeenCalledWith(
      tx,
      'refund-1',
    );
    expect(webhookRepository.updatePayment).toHaveBeenCalledWith(
      'payment-1',
      expect.objectContaining({ status: payment_status.PARTIALLY_REFUNDED }),
      tx,
    );
    expect(tx.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order-1' },
        data: { refund_status: order_refund_summary_status.PARTIALLY_REFUNDED },
      }),
    );
  });

  it('does not guess order refund state when no matching refund record exists', async () => {
    const { useCase, webhookRepository } = makeUseCase();
    webhookRepository.findPaymentByTransaction.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
    });
    tx.orderRefund.findFirst.mockResolvedValue(null);

    await useCase.execute(makeCharge({ amount_refunded: 10000 }));

    expect(webhookRepository.updatePayment).toHaveBeenCalledWith(
      'payment-1',
      expect.objectContaining({ status: payment_status.REFUNDED }),
      tx,
    );
    expect(tx.order.update).not.toHaveBeenCalled();
  });

  it('marks the order refund summary as refunded when all items are refunded', async () => {
    const { useCase, webhookRepository } = makeUseCase();
    webhookRepository.findPaymentByTransaction.mockResolvedValue({
      id: 'payment-1',
      order_id: 'order-1',
    });
    tx.orderRefund.findFirst.mockResolvedValueOnce(
      makeRefund({ refund_type: order_refund_type.FULL }),
    );
    tx.order.findUnique.mockResolvedValue({
      items: [{ id: 'item-1', quantity: 1, refunded_qty: 1 }],
    });

    await useCase.execute(makeCharge({ amount_refunded: 10000 }));

    expect(tx.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          refund_status: order_refund_summary_status.REFUNDED,
        }),
      }),
    );
  });
});
