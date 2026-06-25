import { Injectable, Logger } from '@nestjs/common';
import { order_status, payment_method, payment_status } from '@prisma/client';
import { LoyaltyService } from 'app/module/loyalty/loyalty.service';
import { IncrementSoldCountForCompletedOrderUseCase } from 'app/module/order/use-cases/increment-sold-count-for-completed-order.use-case';
import { OrderNotificationService } from 'app/module/order/order-notification.service';
import Stripe from 'stripe';
import { WebhookRepository } from '../repository/webhook.repository';
import { FulfillWebhookPaidOrderUseCase } from './fulfill-webhook-paid-order.use-case';
import {
  resolveStripePaymentAmount,
  stripeGatewayData,
} from './webhook-payment.util';

@Injectable()
export class HandlePaymentSucceededUseCase {
  constructor(
    private readonly webhookRepository: WebhookRepository,
    private readonly fulfillPaidOrderUseCase: FulfillWebhookPaidOrderUseCase,
    private readonly incrementSoldCountUseCase: IncrementSoldCountForCompletedOrderUseCase,
    private readonly loyaltyService: LoyaltyService,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly logger: Logger,
  ) {}

  async execute(intent: Stripe.PaymentIntent) {
    if (intent.metadata.source === 'admin_manual_order') {
      await this.markAdminManualOrderPaymentPaid(intent);
      return;
    }

    const orderId = intent.metadata.order_id;
    const customerId = intent.metadata.customer_id || undefined;
    if (!orderId) {
      this.logger.error(
        `No order_id found in metadata for PaymentIntent ${intent.id}`,
      );
      return;
    }

    try {
      let shouldSendConfirmation = false;

      await this.webhookRepository.transaction(async (tx) => {
        const existingPayment =
          await this.webhookRepository.findPaymentByTransaction(intent.id, tx);

        if (existingPayment?.status === payment_status.PAID) {
          this.logger.warn(
            `Payment Intent ${intent.id} already processed. Skipping.`,
          );
          return;
        }

        const amount = resolveStripePaymentAmount(intent);

        await this.webhookRepository.upsertPaymentByTransaction(
          intent.id,
          {
            order_id: orderId,
            status: payment_status.PAID,
            payment_method: payment_method.STRIPE,
            amount,
            payment_intent_id: intent.id,
            transaction_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
            gateway_data: stripeGatewayData(intent),
            paid_at: new Date(),
          },
          {
            status: payment_status.PAID,
            payment_method: payment_method.STRIPE,
            amount,
            payment_intent_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
            gateway_data: stripeGatewayData(intent),
            paid_at: new Date(),
          },
          tx,
        );

        await this.fulfillPaidOrderUseCase.execute(orderId, customerId, tx);
        const loyaltyPoints = Number(intent.metadata.loyalty_points);
        const loyaltySubtotal = Number(intent.metadata.loyalty_subtotal);
        const loyaltyShippingFee = Number(intent.metadata.loyalty_shipping_fee);

        if (
          customerId &&
          Number.isFinite(loyaltyPoints) &&
          loyaltyPoints > 0 &&
          Number.isFinite(loyaltySubtotal) &&
          Number.isFinite(loyaltyShippingFee)
        ) {
          await this.loyaltyService.redeemPointsForCheckout(
            customerId,
            {
              orderId,
              points: loyaltyPoints,
              subtotal: loyaltySubtotal,
              shippingFee: loyaltyShippingFee,
            },
            tx,
          );
        }
        await this.incrementSoldCountUseCase.execute(
          orderId,
          order_status.DELIVERED,
          tx,
        );
        shouldSendConfirmation = true;
      });

      if (shouldSendConfirmation) {
        await this.loyaltyService.awardOrderPoints(orderId);
        await this.orderNotificationService.sendOrderConfirmation(orderId);
      }

      this.logger.log(
        `Successfully processed successful payment for order ${orderId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to handle payment success for order ${orderId}`,
        error,
      );
      throw error;
    }
  }

  private async markAdminManualOrderPaymentPaid(intent: Stripe.PaymentIntent) {
    const orderId = intent.metadata.order_id;
    const paymentId = intent.metadata.payment_id;

    if (!orderId) {
      this.logger.error(
        `No order_id found in metadata for admin manual PaymentIntent ${intent.id}`,
      );
      return;
    }

    await this.webhookRepository.transaction(async (tx) => {
      const amount = resolveStripePaymentAmount(intent);
      const paymentData = {
        status: payment_status.PAID,
        payment_method: payment_method.STRIPE,
        amount,
        payment_intent_id: intent.id,
        transaction_id: intent.id,
        client_secret: intent.client_secret,
        gateway_ref: intent.id,
        gateway_data: stripeGatewayData(intent),
        paid_at: new Date(),
      };

      if (paymentId) {
        const payment = await this.webhookRepository.findPaymentById(
          paymentId,
          tx,
        );

        if (payment?.status === payment_status.PAID) {
          return;
        }

        if (payment) {
          await this.webhookRepository.updatePayment(
            payment.id,
            paymentData,
            tx,
          );
          return;
        }
      }

      await this.webhookRepository.upsertPaymentByTransaction(
        intent.id,
        {
          order_id: orderId,
          ...paymentData,
        },
        paymentData,
        tx,
      );
    });
  }
}
