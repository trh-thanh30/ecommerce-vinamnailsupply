import { Injectable, Logger } from '@nestjs/common';
import {
  notification_scope,
  payment_method,
  Prisma,
  user_role,
} from '@prisma/client';
import {
  getVatLabel,
  resolveInvoiceNumber,
  summarizePayments,
} from '@repo/shared/core';
import { EmailService } from 'app/module/email/email.service';
import { AdminEmailRecipientResolver } from 'app/module/email/services/admin-email-recipient.resolver';
import { NotificationService } from 'app/module/notification/services/notification.service';
import { OrderRepository } from '../repositories/order.repository';

type OrderForNotification = Prisma.OrderGetPayload<{
  include: {
    address: true;
    customer: true;
    items: true;
    payments: {
      orderBy: { created_at: 'desc' };
    };
  };
}>;

type RefundForNotification = Prisma.OrderRefundGetPayload<{
  include: {
    order: {
      include: {
        customer: true;
        address: true;
        payments: { orderBy: { created_at: 'desc' } };
      };
    };
    payment: true;
    items: {
      include: {
        order_item: true;
      };
    };
  };
}>;

@Injectable()
export class OrderNotificationService {
  private readonly logger = new Logger(OrderNotificationService.name);

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly emailService: EmailService,
    private readonly adminEmailRecipientResolver: AdminEmailRecipientResolver,
    private readonly notificationService: NotificationService,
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

    const emailContext = this.buildOrderEmailContext(order);
    const displayNumber = order.order_code;
    const recipientEmail =
      order.email || order.customer?.email || order.address?.email;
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
            subject: `Order ${displayNumber} confirmation`,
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

  /**
   * Gửi thông báo cho đơn hàng do admin tạo thủ công.
   * - Chỉ gửi mail xác nhận cho customer (nếu có email).
   * - KHÔNG gửi mail thông báo đến admin (tránh spam khi tạo đơn hàng loạt).
   * - Vẫn tạo in-app notification cho customer (nếu có user).
   */
  async sendAdminCreatedOrderConfirmation(
    orderId: string,
    options?: { stripePaymentLinkUrl?: string | null },
  ) {
    const order = await this.findOrderForNotification(orderId);

    if (!order) {
      this.logger.warn(
        `Cannot send admin-created order confirmation. Order ${orderId} not found.`,
      );
      return;
    }

    // Chỉ tạo in-app notification cho customer, bỏ qua notification admin
    await this.createCustomerOrderNotification(order).catch((error) => {
      this.logger.warn(
        `Cannot create customer notification for order ${order.order_code}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    });

    const recipientEmail =
      order.email || order.customer?.email || order.address?.email;

    if (!recipientEmail) {
      this.logger.warn(
        `Cannot send order confirmation for order ${order.order_code}: missing recipient email.`,
      );
      return;
    }

    await this.emailService
      .sendJob({
        to: recipientEmail,
        template: 'order-confirmation',
        context: {
          ...this.buildOrderEmailContext(order, options),
          subject: `Order ${order.order_code} confirmation`,
        },
        idempotencyKey: options?.stripePaymentLinkUrl
          ? `order-confirmation:${order.id}:stripe-link`
          : `order-confirmation:${order.id}`,
      })
      .catch((error) => {
        this.logger.warn(
          `Cannot queue customer order email for order ${order.order_code}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      });
  }

  async sendOrderPaymentLink(
    orderId: string,
    stripePaymentLinkUrl: string,
    checkoutSessionId?: string | null,
  ) {
    const order = await this.findOrderForNotification(orderId);

    if (!order) {
      this.logger.warn(
        `Cannot send payment link email. Order ${orderId} not found.`,
      );
      return;
    }

    const recipientEmail =
      order.email || order.customer?.email || order.address?.email;

    if (!recipientEmail) {
      this.logger.warn(
        `Cannot send payment link email for order ${order.order_code}: missing recipient email.`,
      );
      return;
    }

    await this.emailService
      .sendJob({
        to: recipientEmail,
        template: 'order-payment-link',
        context: {
          ...this.buildOrderEmailContext(order, { stripePaymentLinkUrl }),
          subject: `Payment link for order ${order.order_code}`,
        },
        idempotencyKey: `order-payment-link:${order.id}:${
          checkoutSessionId || stripePaymentLinkUrl
        }`,
      })
      .catch((error) => {
        this.logger.warn(
          `Cannot queue payment link email for order ${order.order_code}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      });
  }

  async sendAdminOrderPaymentReceived(
    orderId: string,
    checkoutSessionId: string,
  ) {
    const order = await this.findOrderForNotification(orderId);

    if (!order) {
      this.logger.warn(
        `Cannot send payment received email. Order ${orderId} not found.`,
      );
      return;
    }

    const recipientEmail =
      order.email || order.customer?.email || order.address?.email;

    if (!recipientEmail) {
      this.logger.warn(
        `Cannot send payment received email for order ${order.order_code}: missing recipient email.`,
      );
      return;
    }

    await this.emailService
      .sendJob({
        to: recipientEmail,
        template: 'order-payment-received',
        context: {
          ...this.buildOrderEmailContext(order),
          subject: `Payment received for order ${order.order_code}`,
        },
        idempotencyKey: `order-payment-received:${order.id}:${checkoutSessionId}`,
      })
      .catch((error) => {
        this.logger.warn(
          `Cannot queue payment received email for order ${order.order_code}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      });
  }

  async sendRefundNotification(refundId: string) {
    const refund =
      await this.orderRepository.findRefundForNotification(refundId);

    if (!refund) {
      this.logger.warn(
        `Cannot send refund notification. Refund ${refundId} not found.`,
      );
      return;
    }

    await this.createRefundNotifications(refund);
    const invoiceNumber = resolveInvoiceNumber(refund.order.invoice_number);

    const recipientEmail =
      refund.order.email ||
      refund.order.customer?.email ||
      refund.order.address?.email;
    if (!recipientEmail) {
      this.logger.warn(
        `Cannot send refund email for order ${refund.order.order_code}: missing recipient email.`,
      );
      return;
    }

    await this.emailService.sendJob({
      to: recipientEmail,
      template:
        refund.refund_type === 'FULL'
          ? 'order-refund-full'
          : 'order-refund-partial',
      context: {
        ...this.buildRefundEmailContext(refund),
        subject:
          refund.refund_type === 'FULL'
            ? `Invoice ${invoiceNumber} refunded`
            : `Invoice ${invoiceNumber} partially refunded`,
      },
      idempotencyKey: `order-refund:${refund.id}`,
    });
  }

  async sendOrderCancelledNotification(orderId: string) {
    const order = await this.findOrderForNotification(orderId);

    if (!order) {
      this.logger.warn(
        `Cannot send order cancelled notification. Order ${orderId} not found.`,
      );
      return;
    }

    await this.createOrderCancelledNotifications(order);
  }

  async sendAdminStockAlert(
    orderId: string,
    items: Array<{
      name: string;
      requestedQty: number;
      availableQty: number;
    }>,
  ) {
    const order = await this.findOrderForNotification(orderId);
    if (!order || items.length === 0) {
      return;
    }
    const displayNumber = order.order_code;

    await this.notificationService.createSystem({
      title: `Stock issue for order ${displayNumber}`,
      content: `Order ${displayNumber} has item(s) with insufficient stock and needs admin review.`,
      type: 'ADMIN_STOCK_ALERT',
      scope: notification_scope.ROLE,
      target_roles: [user_role.ADMIN, user_role.STAFF],
      metadata: {
        order_id: order.id,
        order_code: order.order_code,
        items,
      },
    });

    const admins = await this.adminEmailRecipientResolver.resolve();
    await Promise.allSettled(
      admins.map((admin) =>
        this.emailService.sendJob({
          to: admin.email,
          template: 'admin-stock-alert',
          context: {
            subject: `Stock issue for order ${displayNumber}`,
            orderCode: displayNumber,
            items,
          },
          idempotencyKey: `admin-stock-alert:${order.id}:${admin.id}`,
        }),
      ),
    );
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
    if (!order.customer?.user_id) {
      return Promise.resolve();
    }

    const displayNumber = order.order_code;
    return this.notificationService.createSystem({
      title: `Order ${displayNumber} created`,
      content: `Your order ${displayNumber} has been created successfully.`,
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
    const displayNumber = order.order_code;
    return this.notificationService.createSystem({
      title: `New order ${displayNumber}`,
      content: `A new order ${displayNumber} has been placed.`,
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

  private async createOrderCancelledNotifications(order: OrderForNotification) {
    const displayNumber = order.order_code;
    const notificationInput = {
      title: `Order ${displayNumber} cancelled`,
      content: `Order ${displayNumber} has been cancelled.`,
      type: 'ORDER_CANCELLED',
      metadata: {
        order_id: order.id,
        order_code: order.order_code,
        status: order.status,
        total_amount: Number(order.total_amount),
        customer_id: order.customer_id,
      },
    };

    const jobs: Promise<unknown>[] = [
      this.notificationService.createSystem({
        ...notificationInput,
        scope: notification_scope.ROLE,
        target_roles: [user_role.ADMIN, user_role.STAFF],
      }),
    ];

    if (order.customer?.user_id) {
      jobs.push(
        this.notificationService.createSystem({
          ...notificationInput,
          scope: notification_scope.USER,
          target_user_ids: [order.customer.user_id],
        }),
      );
    }

    const results = await Promise.allSettled(jobs);

    results.forEach((result) => {
      if (result.status === 'rejected') {
        this.logger.warn(
          `Cannot create cancelled notification for order ${order.order_code}: ${
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason)
          }`,
        );
      }
    });
  }

  private async createRefundNotifications(refund: RefundForNotification) {
    const displayNumber = resolveInvoiceNumber(refund.order.invoice_number);
    const notificationInput = {
      title:
        refund.refund_type === 'FULL'
          ? `Invoice ${displayNumber} refunded`
          : `Invoice ${displayNumber} partially refunded`,
      content:
        refund.refund_type === 'FULL'
          ? `Invoice ${displayNumber} has been fully refunded.`
          : `Invoice ${displayNumber} has a partial refund of £${Number(
              refund.refund_amount,
            ).toFixed(2)}.`,
      type:
        refund.refund_type === 'FULL'
          ? 'ORDER_REFUNDED'
          : 'ORDER_PARTIAL_REFUND',
      metadata: {
        order_id: refund.order_id,
        order_code: refund.order.order_code,
        refund_id: refund.id,
        refund_type: refund.refund_type,
        refund_amount: Number(refund.refund_amount),
      },
    };

    const jobs: Promise<unknown>[] = [
      this.notificationService.createSystem({
        ...notificationInput,
        scope: notification_scope.ROLE,
        target_roles: [user_role.ADMIN, user_role.STAFF],
      }),
    ];

    if (refund.order.customer?.user_id) {
      jobs.push(
        this.notificationService.createSystem({
          ...notificationInput,
          scope: notification_scope.USER,
          target_user_ids: [refund.order.customer.user_id],
        }),
      );
    }

    const results = await Promise.allSettled(jobs);
    results.forEach((result) => {
      if (result.status === 'rejected') {
        this.logger.warn(
          `Cannot create refund notification for ${refund.id}: ${
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason)
          }`,
        );
      }
    });
  }

  private async sendAdminNewOrderEmails(
    order: OrderForNotification,
    emailContext: Record<string, any>,
  ) {
    const admins = await this.adminEmailRecipientResolver.resolve();
    const displayNumber = order.order_code;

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
            subject: `New order ${displayNumber}`,
            customerEmail: order.email || order.customer?.email || '',
            customerUsername: order.customer?.username || 'Walk-in customer',
            orderNote: order.note,
          },
          idempotencyKey: `admin-new-order:${order.id}:${admin.id}`,
        }),
      ),
    );
  }

  private buildOrderEmailContext(
    order: OrderForNotification,
    options?: { stripePaymentLinkUrl?: string | null },
  ) {
    const paymentSummary = summarizePayments(
      order.payments,
      order.total_amount,
    );
    const stripePayment = order.payments.find(
      (payment) =>
        payment.payment_method === payment_method.STRIPE &&
        payment.payment_link_url,
    );
    const subtotal = Number(order.subtotal);
    const discountAmount = Number(order.discount_amount);
    const shippingFee = Number(order.shipping_fee);
    const totalAmount = Number(order.total_amount);
    const vatAmount = Number(order.vat_amount ?? 0);
    const showVatLine = Boolean(order.vat_enabled) && vatAmount > 0;
    const stripePaymentLinkUrl =
      options?.stripePaymentLinkUrl ?? stripePayment?.payment_link_url ?? null;

    return {
      orderCode: order.order_code,
      invoiceNumber: order.invoice_number,
      invoiceIssued: Boolean(order.invoice_number),
      hasCustomerAccount: Boolean(order.customer?.user_id),
      orderStatus: order.status,
      paymentMethod: this.formatPaymentMethod(paymentSummary.method),
      paymentStatus: paymentSummary.status,
      paymentBreakdown: paymentSummary.allocations.map((allocation) => ({
        method: this.formatPaymentMethod(allocation.method),
        amount: allocation.amount.toFixed(2),
      })),
      hasStripePaymentLink: Boolean(stripePaymentLinkUrl),
      stripePaymentLinkUrl,
      showPaymentBreakdown: paymentSummary.isMixed,
      receiverName: order.receiver_name || 'Walk-in customer',
      receiverPhone: order.receiver_phone || '',
      isPickup: order.fulfillment_method === 'PICKUP',
      fulfillmentMethod:
        order.fulfillment_method === 'PICKUP' ? 'Store pickup' : 'Delivery',
      fulfillmentAddress:
        order.fulfillment_method === 'PICKUP'
          ? ''
          : order.shipping_address || '',
      shippingAddress:
        order.fulfillment_method === 'PICKUP'
          ? 'In-store pickup'
          : order.shipping_address || '',
      zipCode: order.zip_code || '',
      orderNote: order.note,
      createdAt: order.created_at.toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      subtotal: subtotal.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      shippingFee: shippingFee.toFixed(2),
      showVatLine,
      vatLabel: getVatLabel({ vat_label: order.vat_label }),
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

  private buildRefundEmailContext(refund: RefundForNotification) {
    const paymentSummary = summarizePayments(
      refund.order.payments,
      refund.order.total_amount,
    );

    return {
      orderCode: refund.order.order_code,
      invoiceNumber: resolveInvoiceNumber(refund.order.invoice_number),
      refundType: refund.refund_type,
      refundReason: refund.reason,
      refundAmount: Number(refund.refund_amount).toFixed(2),
      refundDate: refund.created_at.toLocaleString('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      paymentMethod: this.formatPaymentMethod(paymentSummary.method),
      items: refund.items.map((item) => ({
        name: item.order_item.name,
        quantity: item.quantity,
        refundAmount: Number(item.refund_amount).toFixed(2),
      })),
      year: new Date().getFullYear(),
    };
  }

  private findOrderForNotification(orderId: string) {
    return this.orderRepository.findForNotification(orderId);
  }

  private formatPaymentMethod(method?: payment_method | 'MIXED' | null) {
    if (method === payment_method.CASH_ON_DELIVERY) {
      return 'Cash on Delivery';
    }

    if (method === payment_method.STRIPE) {
      return 'Stripe payment link';
    }

    if (method === payment_method.CARD) {
      return 'Card';
    }

    if (method === payment_method.CASH) {
      return 'Cash';
    }

    if (method === payment_method.BANK_TRANSFER) {
      return 'Bank Transfer';
    }

    if (method === payment_method.PAYPAL) {
      return 'PayPal';
    }

    if (method === 'MIXED') {
      return 'Mixed';
    }

    return 'Pending';
  }
}
