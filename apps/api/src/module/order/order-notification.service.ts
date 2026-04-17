import { Injectable, Logger } from '@nestjs/common';
import { payment_method } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { EmailService } from 'app/module/email/email.service';

@Injectable()
export class OrderNotificationService {
  private readonly logger = new Logger(OrderNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async sendOrderConfirmation(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        address: true,
        customer: true,
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
    });

    if (!order) {
      this.logger.warn(
        `Cannot send order confirmation. Order ${orderId} not found.`,
      );
      return;
    }

    const recipientEmail = order.address?.email || order.customer.email;

    if (!recipientEmail) {
      this.logger.warn(
        `Cannot send order confirmation for order ${order.order_code}: missing recipient email.`,
      );
      return;
    }

    const latestPayment = order.payments[0];

    await this.emailService.sendJob({
      to: recipientEmail,
      template: 'order-confirmation',

      context: {
        subject: `Order ${order.order_code} confirmation`,
        orderCode: order.order_code,
        orderStatus: order.status,
        paymentMethod: this.formatPaymentMethod(latestPayment?.payment_method),
        paymentStatus: latestPayment?.status ?? 'PENDING',
        receiverName: order.receiver_name,
        receiverPhone: order.receiver_phone,
        shippingAddress: order.shipping_address,
        zipCode: order.zip_code,
        createdAt: order.created_at.toLocaleString('en-GB', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        subtotal: Number(order.subtotal).toFixed(2),
        discountAmount: Number(order.discount_amount).toFixed(2),
        shippingFee: Number(order.shipping_fee).toFixed(2),
        totalAmount: Number(order.total_amount).toFixed(2),
        items: order.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unitPrice: Number(item.unit_price).toFixed(2),
          totalPrice: Number(item.total_price).toFixed(2),
        })),
      },
      idempotencyKey: `order-confirmation:${order.id}`,
    });
  }

  private formatPaymentMethod(method?: payment_method | null) {
    if (method === payment_method.CASH_ON_DELIVERY) {
      return 'Cash on Delivery';
    }

    if (method === payment_method.STRIPE) {
      return 'Card';
    }

    return 'Pending';
  }
}
