import { Injectable, Logger } from '@nestjs/common';
import {
  notification_scope,
  payment_method,
  Prisma,
  user_role,
} from '@prisma/client';
import { getVatLabel, isVatVisible } from '@repo/shared';
import { EmailService } from 'app/module/email/email.service';
import { NotificationService } from 'app/module/notification/service/notification.service';
import { VatSettingService } from 'app/module/vat-setting/vat-setting.service';
import { OrderInvoiceService } from './order-invoice.service';
import { OrderRepository } from './repository/order.repository';

type OrderForNotification = Prisma.OrderGetPayload<{
  include: {
    address: true;
    customer: true;
    items: true;
    payments: {
      orderBy: { created_at: 'desc' };
      take: 1;
    };
  };
}>;

@Injectable()
export class OrderNotificationService {
  private readonly logger = new Logger(OrderNotificationService.name);

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly emailService: EmailService,
    private readonly notificationService: NotificationService,
    private readonly orderInvoiceService: OrderInvoiceService,
    private readonly vatSettingService: VatSettingService,
  ) {}

  async sendOrderConfirmation(orderId: string) {
    const order = await this.findOrderForNotification(orderId);

    if (!order) {
      this.logger.warn(
        `Cannot send order confirmation. Order ${orderId} not found.`,
      );
      return;
    }

    await this.createOrderNotifications(order);

    const emailContext = await this.buildOrderEmailContext(order);
    const recipientEmail =
      order.email || order.customer.email || order.address?.email;
    const emailJobs: Promise<void>[] = [
      this.sendAdminNewOrderEmails(order, emailContext),
    ];

    if (recipientEmail) {
      emailJobs.push(
        this.emailService.sendJob({
          to: recipientEmail,
          template: 'order-confirmation',

          context: {
            ...emailContext,
            subject: `Order ${order.order_code} confirmation`,
          },
          idempotencyKey: `order-confirmation:${order.id}`,
        }),
      );
    } else {
      this.logger.warn(
        `Cannot send order confirmation for order ${order.order_code}: missing recipient email.`,
      );
    }

    const results = await Promise.allSettled(emailJobs);

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        return;
      }

      const channel = index === 0 ? 'admin' : 'customer';

      this.logger.warn(
        `Cannot queue ${channel} order email for order ${order.order_code}: ${
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason)
        }`,
      );
    });
  }

  private async createOrderNotifications(order: OrderForNotification) {
    const results = await Promise.allSettled([
      this.createCustomerOrderNotification(order),
      this.createAdminOrderNotification(order),
    ]);

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        return;
      }

      const channel = index === 0 ? 'customer' : 'admin';

      this.logger.warn(
        `Cannot create ${channel} notification for order ${order.order_code}: ${
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason)
        }`,
      );
    });
  }

  private createCustomerOrderNotification(order: OrderForNotification) {
    if (!order.customer.user_id) {
      return Promise.resolve();
    }

    return this.notificationService.createSystem({
      title: `Order ${order.order_code} created`,
      content: `Your order ${order.order_code} has been created successfully.`,
      type: 'ORDER_CREATED',
      scope: notification_scope.USER,
      target_user_ids: [order.customer.user_id],
      metadata: {
        order_id: order.id,
        order_code: order.order_code,
        status: order.status,
        total_amount: Number(order.total_amount),
      },
    });
  }

  private createAdminOrderNotification(order: OrderForNotification) {
    return this.notificationService.createSystem({
      title: `New order ${order.order_code}`,
      content: `A new order ${order.order_code} has been placed.`,
      type: 'ADMIN_ORDER_CREATED',
      scope: notification_scope.ROLE,
      target_roles: [user_role.ADMIN, user_role.STAFF],
      metadata: {
        order_id: order.id,
        order_code: order.order_code,
        status: order.status,
        total_amount: Number(order.total_amount),
        customer_id: order.customer_id,
      },
    });
  }

  private async sendAdminNewOrderEmails(
    order: OrderForNotification,
    emailContext: Record<string, any>,
  ) {
    const admins = await this.orderRepository.findActiveAdminEmails();

    if (admins.length === 0) {
      this.logger.warn(
        `Cannot send admin order email for order ${order.order_code}: no active admin email found.`,
      );
      return;
    }

    await Promise.all(
      admins.map((admin) =>
        this.emailService.sendJob({
          to: admin.email,
          template: 'admin-new-order',
          context: {
            ...emailContext,
            subject: `New order ${order.order_code}`,
            customerEmail: order.email || order.customer.email,
            customerUsername: order.customer.username,
            orderNote: order.note,
          },
          idempotencyKey: `admin-new-order:${order.id}:${admin.email}`,
        }),
      ),
    );
  }

  private async buildOrderEmailContext(order: OrderForNotification) {
    const latestPayment = order.payments[0];
    const vatSetting = await this.vatSettingService.getSetting();
    const subtotal = Number(order.subtotal);
    const discountAmount = Number(order.discount_amount);
    const shippingFee = Number(order.shipping_fee);
    const totalAmount = Number(order.total_amount);
    const netTotalAmount = Math.max(0, subtotal - discountAmount + shippingFee);
    const vatAmount = Math.max(0, totalAmount - netTotalAmount);
    const showVatLine =
      isVatVisible({ ...vatSetting, vat_rate: Number(vatSetting.vat_rate) }) &&
      vatAmount > 0;

    return {
      orderCode: order.order_code,
      orderStatus: order.status,
      paymentMethod: this.formatPaymentMethod(latestPayment?.payment_method),
      paymentStatus: latestPayment?.status ?? 'PENDING',
      invoiceDownloadUrl: this.orderInvoiceService.buildDownloadUrl(
        order.id,
        order.order_code,
      ),
      receiverName: order.receiver_name,
      receiverPhone: order.receiver_phone,
      shippingAddress: order.shipping_address,
      zipCode: order.zip_code,
      orderNote: order.note,
      createdAt: order.created_at.toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      subtotal: subtotal.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      shippingFee: shippingFee.toFixed(2),
      showVatLine,
      vatLabel: getVatLabel({ vat_label: vatSetting.vat_label }),
      vatAmount: vatAmount.toFixed(2),
      totalAmount: totalAmount.toFixed(2),
      year: new Date().getFullYear(),
      items: order.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unitPrice: Number(item.unit_price).toFixed(2),
        totalPrice: Number(item.total_price).toFixed(2),
      })),
    };
  }

  private findOrderForNotification(orderId: string) {
    return this.orderRepository.findForNotification(orderId);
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
