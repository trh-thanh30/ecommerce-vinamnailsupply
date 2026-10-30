import { order_status, payment_method, payment_status } from '@prisma/client';

jest.mock('stripe', () => jest.fn(), { virtual: true });

import { CreateAdminOrderPaymentLinkUseCase } from '../use-cases/create-admin-order-payment-link.use-case';
import { AdminOrderCheckoutSessionService } from '../services/admin-order-checkout-session.service';

function makeOrder(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-1',
    order_code: 'ORD-001',
    invoice_number: 'INV-001',
    email: 'customer@example.com',
    customer_id: 'customer-1',
    status: order_status.PENDING,
    subtotal: 100,
    discount_amount: 0,
    shipping_fee: 5,
    total_amount: 105,
    items: [
      {
        name: 'Desk',
        sku: 'DESK-001',
        quantity: 1,
        total_price: 100,
        image_url: null,
      },
    ],
    payments: [
      {
        id: 'payment-1',
        status: payment_status.PENDING,
        payment_method: payment_method.STRIPE,
        checkout_session_id: 'cs_old',
      },
    ],
    ...overrides,
  };
}

function makeUseCase(order = makeOrder()) {
  const orderRepository = {
    findForPaymentLink: jest.fn().mockResolvedValue(order),
    updatePayment: jest.fn(),
  };
  const stripe = {
    checkout: {
      sessions: {
        retrieve: jest.fn().mockResolvedValue({
          id: 'cs_old',
          status: 'open',
        }),
        expire: jest.fn().mockResolvedValue({ id: 'cs_old' }),
        create: jest.fn().mockResolvedValue({
          id: 'cs_new',
          url: 'https://checkout.stripe.test/new',
          expires_at: 1800000000,
        }),
      },
    },
  };

  return {
    useCase: new CreateAdminOrderPaymentLinkUseCase(
      orderRepository as any,
      stripe as any,
      new AdminOrderCheckoutSessionService(stripe as any),
      { frontendUrl: 'https://shop.example.com' } as any,
    ),
    orderRepository,
    stripe,
  };
}

describe('CreateAdminOrderPaymentLinkUseCase', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('expires the existing pending Checkout Session before generating a new link', async () => {
    const { useCase, stripe, orderRepository } = makeUseCase();

    const result = await useCase.execute('ORD-001');

    expect(stripe.checkout.sessions.retrieve).toHaveBeenCalledWith('cs_old');
    expect(stripe.checkout.sessions.expire).toHaveBeenCalledWith('cs_old');
    expect(
      stripe.checkout.sessions.retrieve.mock.invocationCallOrder[0],
    ).toBeLessThan(stripe.checkout.sessions.expire.mock.invocationCallOrder[0]);
    expect(
      stripe.checkout.sessions.expire.mock.invocationCallOrder[0],
    ).toBeLessThan(stripe.checkout.sessions.create.mock.invocationCallOrder[0]);
    expect(orderRepository.updatePayment).toHaveBeenCalledWith(
      'payment-1',
      expect.objectContaining({
        checkout_session_id: 'cs_new',
        payment_link_url: 'https://checkout.stripe.test/new',
        payment_link_generated_at: expect.any(Date),
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({
        checkout_session_id: 'cs_new',
        payment_link_url: 'https://checkout.stripe.test/new',
        can_regenerate: false,
        regenerate_available_in_seconds: 300,
        generated_new_link: true,
      }),
    );
  });

  it('expires a session invalidated by an order edit before generating its replacement', async () => {
    const { useCase, stripe } = makeUseCase(
      makeOrder({
        payments: [
          {
            id: 'payment-1',
            status: payment_status.PENDING,
            payment_method: payment_method.STRIPE,
            checkout_session_id: null,
            payment_link_url: null,
            payment_link_generated_at: null,
            gateway_data: {
              invalidated_checkout_session_id: 'cs_old',
              invalidated_reason: 'ORDER_EDIT_TOTAL_CHANGED',
            },
          },
        ],
      }),
    );

    await useCase.execute('ORD-001');

    expect(stripe.checkout.sessions.retrieve).toHaveBeenCalledWith('cs_old');
    expect(stripe.checkout.sessions.expire).toHaveBeenCalledWith('cs_old');
    expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
  });

  it('continues generating a new link when the previous session is already expired', async () => {
    const { useCase, stripe } = makeUseCase();
    stripe.checkout.sessions.expire.mockRejectedValueOnce(
      Object.assign(new Error('This Checkout Session is already expired'), {
        code: 'resource_missing',
      }),
    );

    await useCase.execute('ORD-001');

    expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
  });

  it('continues generating a new link without expiring when the previous session is already expired', async () => {
    const { useCase, stripe } = makeUseCase();
    stripe.checkout.sessions.retrieve.mockResolvedValueOnce({
      id: 'cs_old',
      status: 'expired',
    });

    await useCase.execute('ORD-001');

    expect(stripe.checkout.sessions.expire).not.toHaveBeenCalled();
    expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
  });

  it('continues generating a new link when the previous session expires between retrieve and expire', async () => {
    const { useCase, stripe } = makeUseCase();
    stripe.checkout.sessions.expire.mockRejectedValueOnce(
      new Error(
        'Only Checkout Sessions with a status in ["open"] can be expired. This Checkout Session has a status of `expired`.',
      ),
    );

    await useCase.execute('ORD-001');

    expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
  });

  it('returns the current link without calling Stripe during the regenerate cooldown', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-26T10:01:00.000Z'));
    const generatedAt = new Date('2026-06-26T10:00:00.000Z');
    const { useCase, stripe, orderRepository } = makeUseCase(
      makeOrder({
        payments: [
          {
            id: 'payment-1',
            status: payment_status.PENDING,
            payment_method: payment_method.STRIPE,
            checkout_session_id: 'cs_current',
            payment_link_url: 'https://checkout.stripe.test/current',
            payment_link_expires_at: new Date('2026-06-26T10:30:00.000Z'),
            payment_link_generated_at: generatedAt,
          },
        ],
      }),
    );

    const result = await useCase.execute('ORD-001');

    expect(stripe.checkout.sessions.expire).not.toHaveBeenCalled();
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
    expect(orderRepository.updatePayment).not.toHaveBeenCalled();
    expect(result).toEqual(
      expect.objectContaining({
        checkout_session_id: 'cs_current',
        payment_link_url: 'https://checkout.stripe.test/current',
        payment_link_generated_at: generatedAt,
        server_now: '2026-06-26T10:01:00.000Z',
        next_generate_at: new Date('2026-06-26T10:05:00.000Z'),
        can_regenerate: false,
        regenerate_available_in_seconds: 240,
        generated_new_link: false,
      }),
    );
  });
});
