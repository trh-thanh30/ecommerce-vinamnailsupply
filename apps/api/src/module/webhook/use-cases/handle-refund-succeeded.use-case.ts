import { Injectable, Logger } from '@nestjs/common';
import {
  order_refund_status,
  order_refund_summary_status,
  order_refund_type,
  order_status,
  payment_status,
  Prisma,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { InvoiceNumberAllocatorService } from 'app/module/order/services/invoice-number-allocator.service';
import { OrderNotificationService } from 'app/module/order/services/order-notification.service';
import { OrderRefundRepository } from 'app/module/order-refund/repositories/order-refund.repository';
import Stripe from 'stripe';
import { WebhookRepository } from '../repositories/webhook.repository';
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
    private readonly orderRefundRepository: OrderRefundRepository,
    private readonly logger: Logger,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async execute(charge: Stripe.Charge) {
    const paymentIntentId = charge.payment_intent as string;
    if (!paymentIntentId) return;

    try {
      let completedRefundId: string | null = null;
      let cancelledOrderId: string | null = null;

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

        await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
          payment.order_id,
          tx,
        );

        // 2. Find the OrderRefund that is in PROCESSING state for this order
        const stripeRefundIds =
          charge.refunds?.data?.map((refund) => refund.id) ?? [];

        const orderRefundByStripeId = stripeRefundIds.length
          ? await tx.orderRefund.findFirst({
              where: {
                stripe_refund_id: { in: stripeRefundIds },
                status: order_refund_status.PROCESSING,
              },
              include: {
                items: { include: { order_item: true } },
                order: {
                  include: { items: true, coupon_usages: true },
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
              items: { include: { order_item: true } },
              order: {
                include: { items: true, coupon_usages: true },
              },
            },
          }));

        if (!orderRefund) {
          // Fallback for legacy events without an OrderRefund record: update
          // payment gateway data only, and avoid guessing order refund state.
          await this.webhookRepository.updatePayment(
            payment.id,
            {
              status:
                charge.amount_refunded >= charge.amount
                  ? payment_status.REFUNDED
                  : payment_status.PARTIALLY_REFUNDED,
              gateway_data: stripeGatewayData(charge),
            },
            tx,
          );
          await this.invoiceNumberAllocator.issueForRefundWithTransaction(
            payment.order_id,
            tx,
          );
          return;
        }

        await this.applyRefund(tx, orderRefund);

        // 4. Move refund status: PROCESSING → COMPLETED
        await this.orderRefundRepository.completeRefund(tx, orderRefund.id);
        completedRefundId = orderRefund.id;

        // 5. Determine new refund summary status
        const updatedOrder = await tx.order.findUnique({
          where: { id: payment.order_id },
          select: { items: true },
        });
        const newRefundStatus = this.resolveRefundStatus({
          refund_type: orderRefund.refund_type,
          order: updatedOrder,
        });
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

        await this.invoiceNumberAllocator.issueForRefundWithTransaction(
          payment.order_id,
          tx,
        );

        if (newRefundStatus === order_refund_summary_status.REFUNDED) {
          cancelledOrderId = payment.order_id;
        }
      });

      this.logger.log(
        `Successfully processed refund webhook for payment ${paymentIntentId}`,
      );

      if (completedRefundId) {
        try {
          const completedRefund = await this.prisma.orderRefund.findUnique({
            where: { id: completedRefundId },
            select: { notify_customer: true },
          });

          if (completedRefund?.notify_customer) {
            await this.orderNotificationService.sendRefundNotification(
              completedRefundId,
            );
          }
        } catch (error) {
          this.logger.warn(
            `Refund notification failed for ${completedRefundId}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
      }

      if (cancelledOrderId) {
        try {
          await this.orderNotificationService.sendOrderCancelledNotification(
            cancelledOrderId,
          );
        } catch (error) {
          this.logger.warn(
            `Order cancelled notification failed for ${cancelledOrderId}: ${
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

  private async applyRefund(
    tx: Prisma.TransactionClient,
    orderRefund: {
      id: string;
      order_id: string;
      reason: string;
      refund_type: order_refund_type;
      payment_id: string | null;
      notify_customer: boolean;
      items: Array<{
        order_item_id: string;
        quantity: number;
        refund_amount: { toString(): string };
        return_to_inventory: boolean;
        restock_quantity: number;
        order_item: {
          id: string;
          product_id: string | null;
          variant_id: string | null;
        } | null;
      }>;
      order: {
        id: string;
        customer_id: string | null;
        coupon_id: string | null;
        coupon_usages: Array<{ id: string }>;
      } | null;
    },
  ) {
    for (const refundItem of orderRefund.items) {
      await this.orderRefundRepository.markOrderItemRefunded(
        tx,
        refundItem.order_item_id,
        refundItem.quantity,
        new Prisma.Decimal(refundItem.refund_amount.toString()),
      );

      if (
        refundItem.return_to_inventory &&
        refundItem.restock_quantity > 0 &&
        refundItem.order_item
      ) {
        await this.orderRefundRepository.returnInventoryForItem(
          tx,
          orderRefund.order_id,
          refundItem.order_item,
          refundItem.restock_quantity,
        );
      }
    }

    if (
      orderRefund.refund_type === order_refund_type.FULL &&
      orderRefund.order
    ) {
      await this.orderRefundRepository.reverseCoupon(tx, orderRefund.order);
      await this.orderRefundRepository.reverseLoyalty(tx, orderRefund.order);
    }
  }
}
