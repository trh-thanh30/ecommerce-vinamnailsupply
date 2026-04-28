import { Injectable, Logger } from '@nestjs/common';
import { order_status, payment_status } from '@prisma/client';
import Stripe from 'stripe';
import { WebhookRepository } from '../repository/webhook.repository';
import { stripeGatewayData } from './webhook-payment.util';

@Injectable()
export class HandleRefundSucceededUseCase {
  constructor(
    private readonly webhookRepository: WebhookRepository,
    private readonly logger: Logger,
  ) {}

  async execute(charge: Stripe.Charge) {
    const paymentIntentId = charge.payment_intent as string;
    if (!paymentIntentId) return;

    try {
      await this.webhookRepository.transaction(async (tx) => {
        const payment = await this.webhookRepository.findPaymentByTransaction(
          paymentIntentId,
          tx,
        );

        if (!payment) {
          this.logger.error(
            `Payment not found for refund intent ${paymentIntentId}`,
          );
          return;
        }

        await this.webhookRepository.updatePayment(
          payment.id,
          {
            status: payment_status.REFUNDED,
            gateway_data: stripeGatewayData(charge),
          },
          tx,
        );

        await this.webhookRepository.updateOrderStatus(
          payment.order_id,
          order_status.REFUNDED,
          tx,
        );
      });

      this.logger.log(
        `Successfully processed refund for payment ${paymentIntentId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to handle refund for payment ${paymentIntentId}`,
        error,
      );
      throw error;
    }
  }
}
