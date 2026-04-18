import { Injectable, Logger } from '@nestjs/common';
import {
  inventory_action,
  order_status,
  payment_method,
  payment_status,
  Prisma,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { InventoryService } from 'app/module/inventory/inventory.service';
import { OrderNotificationService } from 'app/module/order/order-notification.service';
import Stripe from 'stripe';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);
  private static readonly STRIPE_CURRENCY_SCALE = 100;

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
    private readonly orderNotificationService: OrderNotificationService,
  ) {}

  async handlePaymentSucceeded(intent: Stripe.PaymentIntent) {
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

      await this.prisma.$transaction(async (tx) => {
        const existingPayment = await tx.payment.findUnique({
          where: { transaction_id: intent.id },
        });

        if (existingPayment?.status === payment_status.PAID) {
          this.logger.warn(
            `Payment Intent ${intent.id} already processed. Skipping.`,
          );
          return;
        }

        const amount =
          Number(intent.metadata.total_amount) ||
          intent.amount / WebhookService.STRIPE_CURRENCY_SCALE;

        await tx.payment.upsert({
          where: { transaction_id: intent.id },
          create: {
            order_id: orderId,
            status: payment_status.PAID,
            payment_method: payment_method.STRIPE,
            amount: amount,
            payment_intent_id: intent.id,
            transaction_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
            gateway_data: intent as any,
            paid_at: new Date(),
          },
          update: {
            status: payment_status.PAID,
            payment_method: payment_method.STRIPE,
            amount: amount,
            payment_intent_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
            gateway_data: intent as any,
            paid_at: new Date(),
          },
        });

        await this.fulfillPaidOrder(orderId, customerId, tx);
        shouldSendConfirmation = true;
      });

      if (shouldSendConfirmation) {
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

  async handlePaymentFailed(intent: Stripe.PaymentIntent) {
    const orderId = intent.metadata.order_id;
    if (!orderId) {
      this.logger.error(
        `No order_id found in metadata for PaymentIntent ${intent.id}`,
      );
      return;
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        const amount =
          Number(intent.metadata.total_amount) ||
          intent.amount / WebhookService.STRIPE_CURRENCY_SCALE;

        await tx.payment.upsert({
          where: { transaction_id: intent.id },
          create: {
            order_id: orderId,
            status: payment_status.FAILED,
            payment_method: payment_method.STRIPE,
            amount: amount,
            payment_intent_id: intent.id,
            transaction_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
            gateway_data: intent as any,
          },
          update: {
            status: payment_status.FAILED,
            payment_method: payment_method.STRIPE,
            amount: amount,
            payment_intent_id: intent.id,
            client_secret: intent.client_secret,
            gateway_ref: intent.id,
            gateway_data: intent as any,
          },
        });

        // Tùy chọn: Cập nhật order status nếu cần (ví dụ: vẫn PENDING hoặc CANCELLED)
        // Thông thường giữ PENDING để khách hàng có thể thử thanh toán lại nếu flow cho phép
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

  async handleRefundSucceeded(charge: Stripe.Charge) {
    const paymentIntentId = charge.payment_intent as string;
    if (!paymentIntentId) return;

    try {
      await this.prisma.$transaction(async (tx) => {
        const payment = await tx.payment.findUnique({
          where: { transaction_id: paymentIntentId },
        });

        if (!payment) {
          this.logger.error(
            `Payment not found for refund intent ${paymentIntentId}`,
          );
          return;
        }

        // Cập nhật trạng thái thanh toán: REFUNDED
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: payment_status.REFUNDED,
            gateway_data: charge as any,
          },
        });

        // Cập nhật trạng thái đơn hàng: REFUNDED
        await tx.order.update({
          where: { id: payment.order_id },
          data: { status: order_status.REFUNDED },
        });

        // Tùy chọn: Có thể trả lại hàng vào kho (ADJUST / RETURN)
        // Nhưng thường đây là quy trình manual của Admin nếu là trả hàng vật lý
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

  private async fulfillPaidOrder(
    orderId: string,
    customerId: string | undefined,
    tx: Prisma.TransactionClient,
  ) {
    await tx.order.update({
      where: { id: orderId },
      data: { status: order_status.PROCESSING },
    });

    const orderItems = await tx.orderItem.findMany({
      where: { order_id: orderId },
    });

    for (const item of orderItems) {
      const inventory = await tx.inventory.findFirst({
        where: {
          ...(item.variant_id
            ? { variant_id: item.variant_id }
            : { product_id: item.product_id }),
        },
      });

      if (inventory && inventory.is_tracking) {
        await this.inventoryService.updateStock(
          inventory.id,
          {
            action: inventory_action.EXPORT,
            quantity: item.quantity,
            note: `Automatically deducted after successful payment for order #${orderId}`,
            ref_id: orderId,
          },
          undefined,
          tx,
        );
      }
    }

    if (!customerId) {
      return;
    }

    const cart = await tx.cart.findUnique({
      where: { customer_id: customerId },
    });

    if (!cart) {
      return;
    }

    for (const item of orderItems) {
      if (item.product_id) {
        await tx.cartItem.deleteMany({
          where: {
            cart_id: cart.id,
            product_id: item.product_id,
            variant_id: item.variant_id,
          },
        });
      }
    }
  }
}
