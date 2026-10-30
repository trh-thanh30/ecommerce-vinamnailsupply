import { BadRequestError } from 'app/common/response';
import { AdminOrderCheckoutSessionService } from '../services/admin-order-checkout-session.service';

function buildService() {
  const stripe = {
    checkout: {
      sessions: {
        retrieve: jest.fn().mockResolvedValue({
          id: 'cs_open',
          status: 'open',
          payment_status: 'unpaid',
        }),
        expire: jest.fn().mockResolvedValue({ id: 'cs_open' }),
      },
    },
  };

  return {
    service: new AdminOrderCheckoutSessionService(stripe as never),
    stripe,
  };
}

describe('AdminOrderCheckoutSessionService', () => {
  it('expires an open session and returns fields that invalidate its payment link', async () => {
    const { service, stripe } = buildService();

    const result = await service.invalidateForManualSettlement({
      checkout_session_id: 'cs_open',
      gateway_data: { provider: 'stripe' },
    });

    expect(stripe.checkout.sessions.retrieve).toHaveBeenCalledWith('cs_open');
    expect(stripe.checkout.sessions.expire).toHaveBeenCalledWith('cs_open');
    expect(result).toEqual(
      expect.objectContaining({
        checkout_session_id: null,
        payment_link_url: null,
        payment_link_expires_at: null,
        payment_link_generated_at: null,
        gateway_data: expect.objectContaining({
          provider: 'stripe',
          invalidated_checkout_session_id: 'cs_open',
          invalidated_reason: 'MANUALLY_MARKED_PAID',
          invalidated_at: expect.any(String),
        }),
      }),
    );
  });

  it('rejects manual settlement when Stripe already completed the session', async () => {
    const { service, stripe } = buildService();
    stripe.checkout.sessions.retrieve.mockResolvedValueOnce({
      id: 'cs_paid',
      status: 'complete',
      payment_status: 'paid',
    });

    await expect(
      service.invalidateForManualSettlement({
        checkout_session_id: 'cs_paid',
      }),
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(stripe.checkout.sessions.expire).not.toHaveBeenCalled();
  });

  it('invalidates an already expired link without requesting another expiration', async () => {
    const { service, stripe } = buildService();
    stripe.checkout.sessions.retrieve.mockResolvedValueOnce({
      id: 'cs_expired',
      status: 'expired',
      payment_status: 'unpaid',
    });

    const result = await service.invalidateForManualSettlement({
      checkout_session_id: 'cs_expired',
    });

    expect(stripe.checkout.sessions.expire).not.toHaveBeenCalled();
    expect(result.gateway_data).toEqual(
      expect.objectContaining({
        invalidated_checkout_session_id: 'cs_expired',
      }),
    );
  });
});
