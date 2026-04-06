import { Injectable, Logger } from '@nestjs/common';
import { inventory_action, order_status, payment_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { InventoryService } from 'app/module/inventory/inventory.service';
import Stripe from 'stripe';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  async handlePaymentSucceeded(intent: Stripe.PaymentIntent) {
    const orderId = intent.metadata.order_id;
    if (!orderId) {
      this.logger.error(
        `No order_id found in metadata for PaymentIntent ${intent.id}`,
      );
      return;
    }

    try {
      await this.prisma.$transaction(async (tx) => {
        // Cập nhật trạng thái đơn hàng: PROCESSING (đã thanh toán, chờ xử lý)
        await tx.order.update({
          where: { id: orderId },
          data: { status: order_status.PROCESSING },
        });

        // Cập nhật trạng thái thanh toán: PAID
        // Phải dùng transaction_id vì order_id không còn unique nữa
        await tx.payment.update({
          where: { transaction_id: intent.id },
          data: {
            status: payment_status.PAID,
            paid_at: new Date(),
            gateway_data: intent as any,
          },
        });

        // Trừ số lượng tồn kho
        const itemsToDeduct = await tx.orderItem.findMany({
          where: { order_id: orderId },
        });

        for (const item of itemsToDeduct) {
          // Tìm inventory record cho product/variant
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
        // Xóa những item đã thanh toán khỏi Cart của User
        const customerId = intent.metadata.customer_id;
        if (customerId) {
          const cart = await tx.cart.findUnique({
            where: { customer_id: customerId },
          });
          if (cart) {
            const orderItems = await tx.orderItem.findMany({
              where: { order_id: orderId },
            });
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
      });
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
        // Cập nhật trạng thái thanh toán: FAILED
        await tx.payment.update({
          where: { transaction_id: intent.id },
          data: {
            status: payment_status.FAILED,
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
}
