import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import Stripe from 'stripe';

type CheckoutSessionPayment = {
  checkout_session_id?: string | null;
  gateway_data?: unknown;
};

@Injectable()
export class AdminOrderCheckoutSessionService {
  constructor(private readonly stripe: Stripe) {}

  async expireIfOpen(checkoutSessionId: string | null | undefined) {
    if (!checkoutSessionId) return;

    const session = await this.retrieve(checkoutSessionId);
    if (!session || session.status !== 'open') return;

    await this.expire(checkoutSessionId);
  }

  async invalidateForManualSettlement(payment: CheckoutSessionPayment) {
    const checkoutSessionId = payment.checkout_session_id;

    if (checkoutSessionId) {
      const session = await this.retrieve(checkoutSessionId);

      if (
        session?.status === 'complete' ||
        session?.payment_status === 'paid'
      ) {
        throw new BadRequestError(
          'Stripe has already completed this payment. Wait for payment reconciliation before trying again.',
          'STRIPE_PAYMENT_ALREADY_COMPLETED',
        );
      }

      if (session?.status === 'open') {
        await this.expire(checkoutSessionId);
      }
    }

    return {
      checkout_session_id: null,
      payment_link_url: null,
      payment_link_expires_at: null,
      payment_link_generated_at: null,
      client_secret: null,
      gateway_ref: null,
      gateway_data: this.buildInvalidatedGatewayData(payment),
    };
  }

  private async retrieve(checkoutSessionId: string) {
    try {
      return await this.stripe.checkout.sessions.retrieve(checkoutSessionId);
    } catch (error) {
      if (this.canIgnoreExpireError(error)) return null;
      throw error;
    }
  }

  private async expire(checkoutSessionId: string) {
    try {
      await this.stripe.checkout.sessions.expire(checkoutSessionId);
    } catch (error) {
      if (this.canIgnoreExpireError(error)) return;
      throw error;
    }
  }

  private canIgnoreExpireError(error: unknown) {
    const message = error instanceof Error ? error.message.toLowerCase() : '';

    return (
      message.includes('already expired') ||
      message.includes('has a status of `expired`') ||
      message.includes('has a status of expired') ||
      message.includes('no such checkout.session')
    );
  }

  private buildInvalidatedGatewayData(
    payment: CheckoutSessionPayment,
  ): Prisma.InputJsonObject {
    const current =
      payment.gateway_data &&
      typeof payment.gateway_data === 'object' &&
      !Array.isArray(payment.gateway_data)
        ? payment.gateway_data
        : {};

    return {
      ...current,
      invalidated_checkout_session_id: payment.checkout_session_id ?? null,
      invalidated_reason: 'MANUALLY_MARKED_PAID',
      invalidated_at: new Date().toISOString(),
    } as Prisma.InputJsonObject;
  }
}
