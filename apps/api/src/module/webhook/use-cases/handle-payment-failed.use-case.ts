import { Injectable, Logger } from '@nestjs/common';
import { payment_method, payment_status } from '@prisma/client';
import Stripe from 'stripe';
import { WebhookRepository } from '../repository/webhook.repository';
import {
  resolveStripePaymentAmount,
  stripeGatewayData,
} from './webhook-payment.util';

@Injectable()
export class HandlePaymentFailedUseCase {
  constructor(
    private readonly webhookRepository: WebhookRepository,
    private readonly logger: Logger,
  ) {}

  async execute(intent: Stripe.PaymentIntent) {
    const orderId = intent.metadata.order_id;
    if (!orderId) {
      this.logger.error(
        `No order_id found in metadata for PaymentIntent ${intent.id}`,
      );
      return;
    }

    try {
      await this.webhookRepository.transaction(async (tx) => {
        const amount = resolveStripePaymentAmount(intent);

        await this.webhookRepository.upsertPaymentByTransaction(
          intent.id,
          {
            order_id: orderId,
            status: payment_status.FAILED,
            payment_method: payment_method.STRIPE,
            amount,
            payment_intent_id: intent.id,
            transaction_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
            gateway_data: stripeGatewayData(intent),
          },
          {
            status: payment_status.FAILED,
            payment_method: payment_method.STRIPE,
            amount,
            payment_intent_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
            gateway_data: stripeGatewayData(intent),
          },
          tx,
        );
      });

      this.logger.log(
        `Successfully processed failed payment for order ${orderId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to handle payment failure for order ${orderId}`,
        error,
      );
      throw error;
    }
  }
}
