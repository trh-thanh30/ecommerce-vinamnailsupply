import {
  order_item_refund_status,
  order_refund_status,
  order_refund_type,
  order_status,
  payment_method,
  payment_status,
  Prisma,
} from '@prisma/client';
import { RefundOutOfStockUseCase } from '../use-cases/refund-out-of-stock.use-case';
import { RetryRefundUseCase } from '../use-cases/retry-refund.use-case';

const tx = {
  order: {
    findUnique: jest.fn(),
  },
};

function makeRepository(overrides: Record<string, jest.Mock> = {}) {
  return {
    findRefundableOrder: jest.fn(),
    findOrderIdByCode: jest.fn(),
    listByOrderId: jest.fn(),
    listAll: jest.fn(),
    findById: jest.fn(),
    findByIdOrCode: jest.fn(),
    transaction: jest.fn((handler) => handler(tx)),
    createFullRefund: jest.fn(),
    createPartialRefund: jest.fn(),
    updateRefundStripeId: jest.fn(),
    markRefundFailed: jest.fn(),
    markRefundPending: jest.fn(),
    markOrderFullyRefunded: jest.fn(),
    markOrderPartiallyRefunded: jest.fn(),
    markOrderItemRefunded: jest.fn(),
    returnInventoryForItem: jest.fn(),
    reverseCoupon: jest.fn(),
    reverseLoyalty: jest.fn(),
    ...overrides,
  };
}

function makeUseCase(repository = makeRepository()) {
  const generateOrderRefundUseCase = {
    generateOrderRefundCode: jest.fn().mockResolvedValue('ORF000123'),
  };
  const stripe = {
    refunds: {
      create: jest.fn().mockResolvedValue({ id: 're_123' }),
    },
  };
  const refundHelper = {
    createRefundRecord: jest.fn((handler) => handler()),
    createStripeRefundForRecord: jest.fn(
      async (refundId, paymentIntentId, amount, refundCode) => {
        const stripeRefund = await stripe.refunds.create(
          {
            payment_intent: paymentIntentId,
            amount: Math.round(amount.toNumber() * 100),
            metadata: { order_refund_code: refundCode },
          },
          { idempotencyKey: `order-refund-${refundCode}` },
        );

        return repository.transaction((transaction) =>
          repository.updateRefundStripeId(
            transaction,
            refundId,
            stripeRefund.id,
          ),
        );
      },
    ),
    calculateItemRefundAmount: jest.fn((order, item, quantity) => {
      const lineTotal = new Prisma.Decimal(item.total_price);
      const subtotal = new Prisma.Decimal(order.subtotal);
      const productDiscount = Prisma.Decimal.min(
        new Prisma.Decimal(order.discount_amount ?? 0),
        subtotal,
      );
      const discountShare = subtotal.gt(0)
        ? lineTotal.div(subtotal).mul(productDiscount)
        : new Prisma.Decimal(0);
      const discountedLineTotal = Prisma.Decimal.max(
        lineTotal.minus(discountShare),
        new Prisma.Decimal(0),
      );
      const remainingQty = item.quantity - item.refunded_qty;
      const remainingAmount = discountedLineTotal.minus(
        item.refunded_amount ?? 0,
      );

      return remainingAmount.div(remainingQty).mul(quantity).toDecimalPlaces(2);
    }),
    getRemainingRefundAmount: jest.fn((order) =>
      new Prisma.Decimal(order.total_amount).minus(
        order.refunds
          .filter((refund) => refund.status === order_refund_status.COMPLETED)
          .reduce(
            (sum, refund) => sum.plus(refund.refund_amount),
            new Prisma.Decimal(0),
          ),
      ),
    ),
    toResult: jest.fn((orderCode, refund) => ({
      order_code: orderCode,
      refund_id: refund.id,
      order_refund_code: refund.order_refund_code,
      refund_type: refund.refund_type,
      refund_amount: refund.refund_amount.toFixed(2),
      stripe_refund_id: refund.stripe_refund_id,
      status: refund.status,
    })),
  };

  return {
    useCase: new RefundOutOfStockUseCase(
      repository as any,
      generateOrderRefundUseCase as any,
      refundHelper as any,
    ),
    retryUseCase: new RetryRefundUseCase(
      repository as any,
      refundHelper as any,
    ),
    repository,
    generateOrderRefundUseCase,
    refundHelper,
    stripe,
  };
}

function makeOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-1',
    order_code: 'ORD001',
    status: order_status.CONFIRMED,
    subtotal: new Prisma.Decimal(100),
    discount_amount: new Prisma.Decimal(0),
    total_amount: new Prisma.Decimal(100),
    coupon_id: 'coupon-1',
    customer_id: 'customer-1',
    coupon_usages: [{ id: 'coupon-usage-1' }],
    payments: [
      {
        id: 'payment-1',
        status: payment_status.PAID,
        payment_method: payment_method.STRIPE,
        transaction_id: 'pi_123',
      },
    ],
    refunds: [],
    items: [
      {
        id: 'item-1',
        product_id: 'product-1',
        variant_id: null,
        quantity: 2,
        refunded_qty: 0,
        refunded_amount: new Prisma.Decimal(0),
        refund_status: order_item_refund_status.NONE,
        unit_price: new Prisma.Decimal(30),
        total_price: new Prisma.Decimal(60),
      },
      {
        id: 'item-2',
        product_id: 'product-2',
        variant_id: null,
        quantity: 1,
        refunded_qty: 0,
        refunded_amount: new Prisma.Decimal(0),
        refund_status: order_item_refund_status.NONE,
        unit_price: new Prisma.Decimal(40),
        total_price: new Prisma.Decimal(40),
      },
    ],
    ...overrides,
  } as any;
}

describe('RefundOutOfStockUseCase', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates a Stripe full refund record before Stripe and leaves application to webhook', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(makeOrder());
    repository.createFullRefund.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.FULL,
      refund_amount: new Prisma.Decimal(100),
      stripe_refund_id: null,
      status: order_refund_status.PENDING,
    });
    repository.updateRefundStripeId.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.FULL,
      refund_amount: new Prisma.Decimal(100),
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    const { useCase, stripe } = makeUseCase(repository);

    const result = await useCase.fullByOrderCode(
      'ORD001',
      { reason: 'Out of stock', return_to_inventory: true },
      'admin-1',
    );

    expect(stripe.refunds.create).toHaveBeenCalledWith(
      {
        payment_intent: 'pi_123',
        amount: 10000,
        metadata: { order_refund_code: 'ORF000123' },
      },
      { idempotencyKey: 'order-refund-ORF000123' },
    );
    expect(repository.createFullRefund).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        orderId: 'order-1',
        orderRefundCode: 'ORF000123',
        paymentId: 'payment-1',
        processedBy: 'admin-1',
        stripeRefundId: null,
        status: order_refund_status.PENDING,
      }),
    );
    expect(repository.updateRefundStripeId).toHaveBeenCalledWith(
      tx,
      'refund-1',
      're_123',
    );
    expect(repository.markOrderFullyRefunded).not.toHaveBeenCalledWith(
      tx,
      'order-1',
      'Out of stock',
    );
    expect(repository.markOrderItemRefunded).not.toHaveBeenCalled();
    expect(repository.returnInventoryForItem).not.toHaveBeenCalled();
    expect(repository.reverseCoupon).not.toHaveBeenCalled();
    expect(repository.reverseLoyalty).not.toHaveBeenCalled();
    expect(result).toEqual({
      order_code: 'ORD001',
      refund_id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: 'FULL',
      refund_amount: '100.00',
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
  });

  it('includes zero-value items in a full refund without increasing the Stripe amount', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(
      makeOrder({
        subtotal: new Prisma.Decimal(165),
        total_amount: new Prisma.Decimal(165),
        items: [
          {
            id: 'paid-item',
            product_id: 'product-1',
            variant_id: null,
            quantity: 1,
            refunded_qty: 0,
            refunded_amount: new Prisma.Decimal(0),
            refund_status: order_item_refund_status.NONE,
            unit_price: new Prisma.Decimal(165),
            total_price: new Prisma.Decimal(165),
          },
          {
            id: 'free-item',
            product_id: 'product-2',
            variant_id: null,
            quantity: 100,
            refunded_qty: 0,
            refunded_amount: new Prisma.Decimal(0),
            refund_status: order_item_refund_status.NONE,
            unit_price: new Prisma.Decimal(0),
            total_price: new Prisma.Decimal(0),
          },
        ],
      }),
    );
    repository.createFullRefund.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.FULL,
      refund_amount: new Prisma.Decimal(165),
      stripe_refund_id: null,
      status: order_refund_status.PENDING,
    });
    repository.updateRefundStripeId.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.FULL,
      refund_amount: new Prisma.Decimal(165),
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    const { useCase, stripe } = makeUseCase(repository);

    await useCase.fullByOrderCode('ORD001', { reason: 'Out of stock' });

    expect(repository.createFullRefund).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        refundAmount: new Prisma.Decimal(165),
        items: [
          expect.objectContaining({
            order_item_id: 'paid-item',
            quantity: 1,
            refund_amount: new Prisma.Decimal(165),
          }),
          expect.objectContaining({
            order_item_id: 'free-item',
            quantity: 100,
            refund_amount: new Prisma.Decimal(0),
          }),
        ],
      }),
    );
    expect(stripe.refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 16500 }),
      expect.any(Object),
    );
  });

  it('creates a manual full refund for offline payments without Stripe side effects', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(
      makeOrder({
        payments: [
          {
            id: 'payment-1',
            status: payment_status.PAID,
            payment_method: payment_method.CASH_ON_DELIVERY,
            transaction_id: null,
          },
        ],
      }),
    );
    repository.createFullRefund.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.FULL,
      refund_amount: new Prisma.Decimal(100),
      stripe_refund_id: null,
      status: order_refund_status.MANUAL_REVIEW,
    });
    const { useCase, stripe } = makeUseCase(repository);

    const result = await useCase.fullByOrderCode('ORD001', {
      reason: 'Out of stock',
    });

    expect(stripe.refunds.create).not.toHaveBeenCalled();
    expect(repository.markOrderFullyRefunded).not.toHaveBeenCalled();
    expect(repository.markOrderItemRefunded).not.toHaveBeenCalled();
    expect(result.status).toBe(order_refund_status.MANUAL_REVIEW);
  });

  it('creates a Stripe partial refund record before Stripe and leaves application to webhook', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(makeOrder());
    repository.createPartialRefund.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(30),
      stripe_refund_id: null,
      status: order_refund_status.PENDING,
    });
    repository.updateRefundStripeId.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(30),
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    const { useCase, stripe } = makeUseCase(repository);

    const result = await useCase.partialByOrderCode(
      'ORD001',
      {
        reason: 'Out of stock',
        items: [
          {
            order_item_id: 'item-1',
            quantity: 1,
            return_to_inventory: true,
            restock_quantity: 1,
          },
        ],
      },
      'admin-1',
    );

    expect(stripe.refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 3000 }),
      expect.any(Object),
    );
    expect(repository.createPartialRefund).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        refundAmount: new Prisma.Decimal(30),
        stripeRefundId: null,
        status: order_refund_status.PENDING,
        items: [
          expect.objectContaining({
            order_item_id: 'item-1',
            quantity: 1,
            refund_amount: new Prisma.Decimal(30),
            return_to_inventory: true,
            restock_quantity: 1,
          }),
        ],
      }),
    );
    expect(repository.updateRefundStripeId).toHaveBeenCalledWith(
      tx,
      'refund-1',
      're_123',
    );
    expect(repository.markOrderItemRefunded).not.toHaveBeenCalled();
    expect(repository.returnInventoryForItem).not.toHaveBeenCalled();
    expect(repository.markOrderPartiallyRefunded).not.toHaveBeenCalled();
    expect(repository.markOrderFullyRefunded).not.toHaveBeenCalled();
    expect(result.refund_amount).toBe('30.00');
  });

  it('allocates order-level product discount across partial refund items', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(
      makeOrder({
        discount_amount: new Prisma.Decimal(10),
        total_amount: new Prisma.Decimal(90),
      }),
    );
    repository.createPartialRefund.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(27),
      stripe_refund_id: null,
      status: order_refund_status.PENDING,
    });
    repository.updateRefundStripeId.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(27),
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    const { useCase, stripe } = makeUseCase(repository);

    await useCase.partialByOrderCode('ORD001', {
      reason: 'Out of stock',
      items: [{ order_item_id: 'item-1', quantity: 1 }],
    });

    expect(stripe.refunds.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 2700 }),
      expect.any(Object),
    );
    expect(repository.createPartialRefund).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        refundAmount: new Prisma.Decimal(27),
        items: [
          expect.objectContaining({
            order_item_id: 'item-1',
            refund_amount: new Prisma.Decimal(27),
          }),
        ],
      }),
    );
  });

  it('retries a pending Stripe refund without creating a duplicate refund record', async () => {
    const repository = makeRepository();
    repository.findByIdOrCode.mockResolvedValue({
      id: 'refund-1',
      order_id: 'order-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(27),
      stripe_refund_id: null,
      status: order_refund_status.PENDING,
      order: { order_code: 'ORD001' },
      payment: {
        payment_method: payment_method.STRIPE,
        transaction_id: 'pi_123',
      },
    });
    repository.updateRefundStripeId.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(27),
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    const { retryUseCase, stripe } = makeUseCase(repository);

    await expect(retryUseCase.retryStripeRefund('ORF000123')).resolves.toEqual({
      order_code: 'ORD001',
      refund_id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: 'PARTIAL',
      refund_amount: '27.00',
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    expect(repository.createPartialRefund).not.toHaveBeenCalled();
    expect(repository.createFullRefund).not.toHaveBeenCalled();
    expect(stripe.refunds.create).toHaveBeenCalledTimes(1);
  });

  it('moves a failed Stripe refund back to pending before retrying Stripe', async () => {
    const repository = makeRepository();
    repository.findByIdOrCode.mockResolvedValue({
      id: 'refund-1',
      order_id: 'order-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(27),
      stripe_refund_id: null,
      status: order_refund_status.FAILED,
      order: { order_code: 'ORD001' },
      payment: {
        payment_method: payment_method.STRIPE,
        transaction_id: 'pi_123',
      },
    });
    repository.updateRefundStripeId.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(27),
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    const { retryUseCase } = makeUseCase(repository);

    await retryUseCase.retryStripeRefund('ORF000123');

    expect(repository.markRefundPending).toHaveBeenCalledWith(tx, 'refund-1');
  });

  it('treats partial refund as full when all remaining items are selected', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(makeOrder());
    repository.createPartialRefund.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(100),
      stripe_refund_id: null,
      status: order_refund_status.PENDING,
    });
    repository.updateRefundStripeId.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.PARTIAL,
      refund_amount: new Prisma.Decimal(100),
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    const { useCase } = makeUseCase(repository);

    await useCase.partialByOrderCode('ORD001', {
      reason: 'All unavailable',
      items: [
        { order_item_id: 'item-1', quantity: 2 },
        { order_item_id: 'item-2', quantity: 1 },
      ],
    });

    expect(repository.markOrderFullyRefunded).not.toHaveBeenCalled();
    expect(repository.reverseCoupon).not.toHaveBeenCalled();
    expect(repository.reverseLoyalty).not.toHaveBeenCalled();
    expect(repository.markOrderPartiallyRefunded).not.toHaveBeenCalled();
  });

  it('rejects partial items that do not belong to the order', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(makeOrder());
    const { useCase } = makeUseCase(repository);

    await expect(
      useCase.partialByOrderCode('ORD001', {
        reason: 'Out of stock',
        items: [{ order_item_id: 'missing', quantity: 1 }],
      }),
    ).rejects.toThrow('Selected refund item does not belong to this order');
  });

  it('rejects duplicate partial refund lines for the same order item', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(makeOrder());
    const { useCase } = makeUseCase(repository);

    await expect(
      useCase.partialByOrderCode('ORD001', {
        reason: 'Out of stock',
        items: [
          { order_item_id: 'item-1', quantity: 1 },
          { order_item_id: 'item-1', quantity: 1 },
        ],
      }),
    ).rejects.toThrow('Duplicate refund item lines are not allowed');
  });

  it('does not create zero quantity refund items during a full refund', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(
      makeOrder({
        items: [
          {
            id: 'item-1',
            product_id: 'product-1',
            variant_id: null,
            quantity: 2,
            refunded_qty: 2,
            refunded_amount: new Prisma.Decimal(60),
            refund_status: order_item_refund_status.REFUNDED,
            unit_price: new Prisma.Decimal(30),
            total_price: new Prisma.Decimal(60),
          },
          {
            id: 'item-2',
            product_id: 'product-2',
            variant_id: null,
            quantity: 1,
            refunded_qty: 0,
            refunded_amount: new Prisma.Decimal(0),
            refund_status: order_item_refund_status.NONE,
            unit_price: new Prisma.Decimal(40),
            total_price: new Prisma.Decimal(40),
          },
        ],
        refunds: [
          {
            refund_type: order_refund_type.PARTIAL,
            status: order_refund_status.COMPLETED,
            refund_amount: new Prisma.Decimal(60),
          },
        ],
      }),
    );
    repository.createFullRefund.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.FULL,
      refund_amount: new Prisma.Decimal(40),
      stripe_refund_id: null,
      status: order_refund_status.PENDING,
    });
    repository.updateRefundStripeId.mockResolvedValue({
      id: 'refund-1',
      order_refund_code: 'ORF000123',
      refund_type: order_refund_type.FULL,
      refund_amount: new Prisma.Decimal(40),
      stripe_refund_id: 're_123',
      status: order_refund_status.PROCESSING,
    });
    const { useCase } = makeUseCase(repository);

    await useCase.fullByOrderCode('ORD001', {
      reason: 'Remaining unavailable',
    });

    expect(repository.createFullRefund).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        items: [
          expect.objectContaining({
            order_item_id: 'item-2',
            quantity: 1,
            refund_amount: new Prisma.Decimal(40),
          }),
        ],
      }),
    );
  });

  it('rejects restock quantity greater than refunded quantity', async () => {
    const repository = makeRepository();
    repository.findRefundableOrder.mockResolvedValue(makeOrder());
    const { useCase } = makeUseCase(repository);

    await expect(
      useCase.partialByOrderCode('ORD001', {
        reason: 'Out of stock',
        items: [
          {
            order_item_id: 'item-1',
            quantity: 1,
            return_to_inventory: true,
            restock_quantity: 2,
          },
        ],
      }),
    ).rejects.toThrow('Restock quantity cannot exceed refund quantity');
  });

  it('lists refunds by order code', async () => {
    const repository = makeRepository();
    repository.findOrderIdByCode.mockResolvedValue({ id: 'order-1' });
    repository.listByOrderId.mockResolvedValue([{ id: 'refund-1' }]);
    const { useCase } = makeUseCase(repository);

    await expect(useCase.listByOrderCode('ORD001')).resolves.toEqual([
      { id: 'refund-1' },
    ]);
    expect(repository.listByOrderId).toHaveBeenCalledWith('order-1');
  });

  it('throws when finding a missing refund by id', async () => {
    const repository = makeRepository();
    repository.findByIdOrCode.mockResolvedValue(null);
    const { useCase } = makeUseCase(repository);

    await expect(useCase.findByIdOrCode('missing')).rejects.toThrow('Refund');
  });
});
