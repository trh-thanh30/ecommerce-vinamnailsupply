import { Injectable, Logger } from '@nestjs/common';
import { payment_method, payment_status } from '@prisma/client';
import Stripe from 'stripe';
import { WebhookRepository } from '../repository/webhook.repository';

@Injectable()
export class HandleCheckoutSessionCompletedUseCase {
  constructor(
    private readonly webhookRepository: WebhookRepository,
    private readonly logger: Logger,
  ) {}

  async execute(session: Stripe.Checkout.Session) {
    if (session.metadata?.source !== 'admin_manual_order') {
      return;
    }

    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id;
    const paymentId = session.metadata.payment_id;
    const orderId = session.metadata.order_id;

    if (!orderId) {
      this.logger.error(
        `No order_id found in metadata for Checkout Session ${session.id}`,
      );
      return;
    }

    await this.webhookRepository.transaction(async (tx) => {
      const payment =
        (paymentId
          ? await this.webhookRepository.findPaymentById(paymentId, tx)
          : null) ||
        (await this.webhookRepository.findPaymentByCheckoutSessionId(
          session.id,
          tx,
        ));

      if (payment?.status === payment_status.PAID) {
        return;
      }

      const paidAt = new Date();
      const amount = Number(session.amount_total ?? 0) / 100;
      const paymentData = {
        status: payment_status.PAID,
        payment_method: payment_method.STRIPE,
        amount,
        payment_intent_id: paymentIntentId,
        transaction_id: paymentIntentId,
        checkout_session_id: session.id,
        payment_link_url: session.url,
        payment_link_expires_at: session.expires_at
          ? new Date(session.expires_at * 1000)
          : null,
        gateway_ref: paymentIntentId || session.id,
        gateway_data: {
          provider: 'stripe',
          checkout_session_id: session.id,
          payment_intent_id: paymentIntentId ?? null,
          payment_status: session.payment_status,
          status: session.status,
        },
        paid_at: paidAt,
      };

      if (payment) {
        await this.webhookRepository.updatePayment(payment.id, paymentData, tx);
        return;
      }

      if (!paymentIntentId) {
        this.logger.error(
          `No payment_intent found for Checkout Session ${session.id}`,
        );
        return;
      }

      await this.webhookRepository.upsertPaymentByTransaction(
        paymentIntentId,
        {
          order_id: orderId,
          ...paymentData,
          transaction_id: paymentIntentId,
        },
        paymentData,
        tx,
      );
    });
  }
}
