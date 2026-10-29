import {
  order_status,
  payment_method,
  payment_status,
  Prisma,
} from '@prisma/client';

jest.mock('stripe', () => jest.fn(), { virtual: true });

import { CreatePaymentIntentUseCase } from '../../payment/use-cases/create-payment-intent.use-case';

function makeAddress() {
  return {
    id: 'address-1',
    first_name: 'Jane',
    last_name: 'Doe',
    email: 'customer@example.com',
    company: null,
    receiver_name: 'Jane Doe',
    phone: '07000000000',
    address_line1: '1 Test Street',
    address_line2: null,
    city: 'London',
    state: null,
    country: 'GB',
    postal_code: 'SW1A 1AA',
    note: null,
  };
}

function makeUseCase(
  selectedItems: Array<Record<string, unknown>>,
  coupon: { id: string } | null = null,
  codAvailable = true,
  totalAmount = 95,
) {
  const paymentRepository = {
    transaction: jest.fn(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback('tx'),
    ),
    createPayment: jest.fn().mockResolvedValue({
      id: 'payment-1',
      status: payment_status.PENDING,
    }),
    findOrderForRetry: jest.fn(),
    deleteCartItemsByIds: jest.fn().mockResolvedValue(undefined),
    maybeIncrementSoldCountForCompletedOrder: jest
      .fn()
      .mockResolvedValue(undefined),
  };
  const checkoutStateUseCase = {
    syncGuestCustomerProfile: jest.fn().mockResolvedValue(undefined),
    execute: jest.fn().mockResolvedValue({
      subtotal: 100,
      discountAmount: 10,
      finalShippingFee: 5,
      totalAmount,
      selectedItems,
      address: makeAddress(),
      coupon,
      loyaltyRedemption: null,
      codAvailable,
    }),
  };
  const couponService = {
    applyCoupon: jest.fn().mockResolvedValue(undefined),
  };
  const orderService = {
    createOrder: jest.fn().mockResolvedValue({
      id: 'order-1',
      order_code: 'ORD-1',
    }),
  };
  const orderNotificationService = {
    sendOrderConfirmation: jest.fn().mockResolvedValue(undefined),
  };
  const loyaltyService = {
    awardOrderPoints: jest.fn().mockResolvedValue(undefined),
    redeemPointsForCheckout: jest.fn(),
  };
  const configService = {
    get: jest.fn().mockReturnValue(false),
  };
  const fulfillPaidOrderUseCase = {
    execute: jest.fn().mockResolvedValue(undefined),
  };
  const invoiceNumberAllocator = {
    lockOrderForInvoiceWithTransaction: jest.fn().mockResolvedValue(undefined),
    issueForOrderWithTransaction: jest.fn().mockResolvedValue(undefined),
  };

  const useCase = new CreatePaymentIntentUseCase(
    paymentRepository as never,
    checkoutStateUseCase as never,
    {} as never,
    couponService as never,
    loyaltyService as never,
    orderService as never,
    orderNotificationService as never,
    fulfillPaidOrderUseCase as never,
    {} as never,
    configService as never,
    invoiceNumberAllocator as never,
  );

  return {
    useCase,
    couponService,
    paymentRepository,
    invoiceNumberAllocator,
  };
}

const baseDto = {
  selected_item_ids: ['cart-item-1', 'cart-item-2'],
  payment_method: payment_method.CASH_ON_DELIVERY,
};

describe('CreatePaymentIntentUseCase bulk coupon usage', () => {
  it('issues an invoice when a zero-total order is marked paid', async () => {
    const { useCase, invoiceNumberAllocator } = makeUseCase([], null, true, 0);

    await useCase.execute(
      { ...baseDto, payment_method: payment_method.STRIPE },
      'customer-1',
    );

    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).toHaveBeenCalledWith('order-1', 'tx');
  });

  it('rejects COD before creating an order when the delivery postcode is not allowed', async () => {
    const { useCase, paymentRepository } = makeUseCase([], null, false);

    await expect(useCase.execute(baseDto, 'customer-1')).rejects.toThrow(
      'Cash on Delivery is not available for the selected delivery postcode',
    );
    expect(paymentRepository.transaction).not.toHaveBeenCalled();
  });

  it('records one usage for each unique auto-applied bulk coupon when creating order', async () => {
    const { useCase, couponService } = makeUseCase([
      { applied_discount: { coupon_id: 'bulk-1' } },
      { applied_discount: { coupon_id: 'bulk-1' } },
      { applied_discount: { coupon_id: 'bulk-2' } },
    ]);

    await useCase.execute(baseDto, 'customer-1');

    expect(couponService.applyCoupon).toHaveBeenCalledTimes(2);
    expect(couponService.applyCoupon).toHaveBeenNthCalledWith(
      1,
      'bulk-1',
      'customer-1',
      'order-1',
      'tx',
    );
    expect(couponService.applyCoupon).toHaveBeenNthCalledWith(
      2,
      'bulk-2',
      'customer-1',
      'order-1',
      'tx',
    );
  });

  it('does not record duplicate bulk usage for the manual coupon already applied', async () => {
    const { useCase, couponService } = makeUseCase(
      [
        { applied_discount: { coupon_id: 'manual-1' } },
        { applied_discount: { coupon_id: 'bulk-2' } },
      ],
      { id: 'manual-1' },
    );

    await useCase.execute(baseDto, 'customer-1');

    expect(couponService.applyCoupon).toHaveBeenCalledTimes(2);
    expect(couponService.applyCoupon).toHaveBeenNthCalledWith(
      1,
      'manual-1',
      'customer-1',
      'order-1',
      'tx',
    );
    expect(couponService.applyCoupon).toHaveBeenNthCalledWith(
      2,
      'bulk-2',
      'customer-1',
      'order-1',
      'tx',
    );
  });

  it('creates COD payment and removes selected cart items after order creation', async () => {
    const { useCase, paymentRepository, invoiceNumberAllocator } = makeUseCase(
      [],
    );

    await useCase.execute(baseDto, 'customer-1');

    expect(paymentRepository.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        status: payment_status.PENDING,
        payment_method: payment_method.CASH_ON_DELIVERY,
        amount: expect.any(Prisma.Decimal),
      }),
      'tx',
    );
    expect(paymentRepository.deleteCartItemsByIds).toHaveBeenCalledWith(
      baseDto.selected_item_ids,
      'tx',
    );
    expect(
      invoiceNumberAllocator.issueForOrderWithTransaction,
    ).not.toHaveBeenCalled();
  });

  it('rejects retry payment when the retry window has expired', async () => {
    const { useCase, paymentRepository } = makeUseCase([]);
    const oldDate = new Date(Date.now() - 25 * 60 * 60 * 1000);
    paymentRepository.findOrderForRetry.mockResolvedValue({
      id: 'order-1',
      order_code: 'ORD-1',
      status: order_status.PENDING,
      total_amount: new Prisma.Decimal(95),
      created_at: oldDate,
      payments: [
        {
          payment_method: payment_method.STRIPE,
          created_at: oldDate,
        },
      ],
    });

    await expect(
      useCase.execute(
        {
          order_id: 'order-1',
          selected_item_ids: [],
          payment_method: payment_method.STRIPE,
        },
        'customer-1',
      ),
    ).rejects.toThrow('Payment retry window has expired');
  });
});
