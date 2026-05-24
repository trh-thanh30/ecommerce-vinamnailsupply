import { Injectable, Logger } from '@nestjs/common';
import {
  order_refund_status,
  order_refund_summary_status,
  order_refund_type,
  order_status,
  payment_status,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { OrderNotificationService } from 'app/module/order/order-notification.service';
import Stripe from 'stripe';
import { WebhookRepository } from '../repository/webhook.repository';
import { stripeGatewayData } from './webhook-payment.util';

/**
 * Handles Stripe `charge.refunded` webhook events.
 *
 * Flow:
 *  1. Find the OrderRefund record by stripe_refund_id (set when we called stripe.refunds.create).
 *  2. Move refund status: PROCESSING → COMPLETED.
 *  3. Update payment status → REFUNDED or PARTIALLY_REFUNDED.
 *  4. Update order refund_status, leaving fulfillment/shipping status intact.
 */
@Injectable()
export class HandleRefundSucceededUseCase {
  constructor(
    private readonly webhookRepository: WebhookRepository,
    private readonly prisma: PrismaService,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly logger: Logger,
  ) {}

  async execute(charge: Stripe.Charge) {
    const paymentIntentId = charge.payment_intent as string;
    if (!paymentIntentId) return;

    try {
      let completedRefundId: string | null = null;

      await this.webhookRepository.transaction(async (tx) => {
        // 1. Find the payment record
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

        // 2. Find the OrderRefund that is in PROCESSING state for this order
        const stripeRefundId = charge.refunds?.data?.[0]?.id ?? null;

        const orderRefundByStripeId = stripeRefundId
          ? await tx.orderRefund.findFirst({
              where: {
                stripe_refund_id: stripeRefundId,
                status: order_refund_status.PROCESSING,
              },
              include: {
                order: {
                  select: { id: true, items: true },
                },
              },
            })
          : null;

        const orderRefund =
          orderRefundByStripeId ??
          (await tx.orderRefund.findFirst({
            where: {
              payment_id: payment.id,
              status: order_refund_status.PROCESSING,
            },
            orderBy: { created_at: 'desc' },
            include: {
              order: {
                select: { id: true, items: true },
              },
            },
          }));

        if (!orderRefund) {
          // Fallback: no matching OrderRefund found (old flow), just update order
          await this.webhookRepository.updatePayment(
            payment.id,
            {
              status: payment_status.REFUNDED,
              gateway_data: stripeGatewayData(charge),
            },
            tx,
          );
          await tx.order.update({
            where: { id: payment.order_id },
            data: {
              status: order_status.CANCELLED,
              refund_status: order_refund_summary_status.REFUNDED,
            },
          });
          return;
        }

        // 4. Move refund status: PROCESSING → COMPLETED
        await tx.orderRefund.update({
          where: { id: orderRefund.id },
          data: { status: order_refund_status.COMPLETED },
        });
        completedRefundId = orderRefund.id;

        // 5. Determine new refund summary status
        const newRefundStatus = this.resolveRefundStatus(orderRefund);
        const newPaymentStatus =
          newRefundStatus === order_refund_summary_status.REFUNDED
            ? payment_status.REFUNDED
            : payment_status.PARTIALLY_REFUNDED;

        await this.webhookRepository.updatePayment(
          payment.id,
          {
            status: newPaymentStatus,
            gateway_data: stripeGatewayData(charge),
          },
          tx,
        );

        await tx.order.update({
          where: { id: payment.order_id },
          data: {
            refund_status: newRefundStatus,
            ...(newRefundStatus === order_refund_summary_status.REFUNDED
              ? { status: order_status.CANCELLED }
              : {}),
          },
        });
      });

      this.logger.log(
        `Successfully processed refund webhook for payment ${paymentIntentId}`,
      );

      if (completedRefundId) {
        try {
          await this.orderNotificationService.sendRefundNotification(
            completedRefundId,
          );
        } catch (error) {
          this.logger.warn(
            `Refund notification failed for ${completedRefundId}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }
    } catch (error) {
      this.logger.error(
        `Failed to handle refund for payment ${paymentIntentId}`,
        error,
      );
      throw error;
    }
  }

  private resolveRefundStatus(orderRefund: {
    refund_type: order_refund_type;
    order: { items: { quantity: number; refunded_qty: number }[] } | null;
  }): order_refund_summary_status {
    if (orderRefund.refund_type === order_refund_type.FULL) {
      return order_refund_summary_status.REFUNDED;
    }

    // Partial: check if every item has been fully refunded
    const allItemsRefunded =
      orderRefund.order?.items.every(
        (item) => item.refunded_qty >= item.quantity,
      ) ?? false;

    return allItemsRefunded
      ? order_refund_summary_status.REFUNDED
      : order_refund_summary_status.PARTIALLY_REFUNDED;
  }
}
