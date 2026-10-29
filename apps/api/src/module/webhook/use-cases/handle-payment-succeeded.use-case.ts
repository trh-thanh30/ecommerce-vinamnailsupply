import { Injectable, Logger } from '@nestjs/common';
import { order_status, payment_method, payment_status } from '@prisma/client';
import { LoyaltyService } from 'app/module/loyalty/loyalty.service';
import { IncrementSoldCountForCompletedOrderUseCase } from 'app/module/order/use-cases/increment-sold-count-for-completed-order.use-case';
import { InvoiceNumberAllocatorService } from 'app/module/order/services/invoice-number-allocator.service';
import { OrderNotificationService } from 'app/module/order/services/order-notification.service';
import Stripe from 'stripe';
import { WebhookRepository } from '../repositories/webhook.repository';
import { FulfillWebhookPaidOrderUseCase } from './fulfill-webhook-paid-order.use-case';
import {
  duplicateStripeGatewayData,
  DUPLICATE_PAYMENT_STATUS,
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
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async execute(intent: Stripe.PaymentIntent) {
    if (intent.metadata.source === 'admin_manual_order') {
      this.logger.debug?.(
        `Admin manual PaymentIntent ${intent.id} received; Checkout Session webhook will reconcile active payment link.`,
      );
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
        const lockedOrder =
          await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
            orderId,
            tx,
          );
        const orderWasCancelled = lockedOrder.status === order_status.CANCELLED;
        const existingPayment =
          await this.webhookRepository.findPaymentByTransaction(intent.id, tx);

        if (existingPayment?.status === payment_status.PAID) {
          if (!orderWasCancelled) {
            await this.invoiceNumberAllocator.issueForOrderWithTransaction(
              orderId,
              tx,
            );
          }
          this.logger.warn(
            `Payment Intent ${intent.id} already processed. Skipping.`,
          );
          return;
        }

        if (existingPayment?.status === DUPLICATE_PAYMENT_STATUS) {
          this.logger.warn(
            `Duplicate Payment Intent ${intent.id} already recorded. Skipping.`,
          );
          return;
        }

        const amount = resolveStripePaymentAmount(intent);
        const paidPayment =
          await this.webhookRepository.findPaidPaymentForOrder(orderId, tx);

        if (
          paidPayment &&
          paidPayment.transaction_id !== intent.id &&
          existingPayment?.status !== DUPLICATE_PAYMENT_STATUS
        ) {
          if (!orderWasCancelled) {
            await this.invoiceNumberAllocator.issueForOrderWithTransaction(
              orderId,
              tx,
            );
          }
          await this.recordDuplicatePayment(
            orderId,
            paidPayment.id,
            intent,
            amount,
            tx,
          );
          return;
        }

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

        if (orderWasCancelled) {
          this.logger.warn(
            `Payment Intent ${intent.id} succeeded after order ${orderId} was cancelled. Payment was recorded without issuing or fulfilling the order.`,
          );
          return;
        }

        await this.invoiceNumberAllocator.issueForOrderWithTransaction(
          orderId,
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

  private async recordDuplicatePayment(
    orderId: string,
    duplicateOfPaymentId: string | null,
    intent: Stripe.PaymentIntent,
    amount: number,
    tx: Parameters<WebhookRepository['updatePayment']>[2],
  ) {
    const paymentData = {
      status: DUPLICATE_PAYMENT_STATUS,
      payment_method: payment_method.STRIPE,
      amount,
      payment_intent_id: intent.id,
      transaction_id: intent.id,
      client_secret: intent.client_secret,
      gateway_ref: intent.id,
      gateway_data: duplicateStripeGatewayData(intent, duplicateOfPaymentId),
      paid_at: new Date(),
    };

    await this.webhookRepository.upsertPaymentByTransaction(
      intent.id,
      {
        order_id: orderId,
        ...paymentData,
      },
      paymentData,
      tx,
    );
  }
}
