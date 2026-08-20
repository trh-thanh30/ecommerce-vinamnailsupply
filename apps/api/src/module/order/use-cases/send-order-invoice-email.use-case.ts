import { Injectable, Logger } from '@nestjs/common';
import { Prisma, type User } from '@prisma/client';
import { EmailService } from 'app/module/email/email.service';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { OrderAdminRepository } from '../repository/order-admin.repository';
import { OrderInvoiceService } from '../services/order-invoice.service';

const emailSchema = z.string().email();

@Injectable()
export class SendOrderInvoiceEmailUseCase {
  private readonly logger = new Logger(SendOrderInvoiceEmailUseCase.name);

  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly emailService: EmailService,
    private readonly orderInvoiceService: OrderInvoiceService,
  ) {}

  async execute(orderCode: string, actor: User) {
    const order =
      await this.orderAdminRepository.findForInvoiceEmail(orderCode);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    const invoiceNumber = order.invoice_number?.trim();
    if (!invoiceNumber) {
      throw new BadRequestError('Invoice has not been issued for this order');
    }

    const recipient = this.resolveRecipientEmail(order);
    if (!recipient || !emailSchema.safeParse(recipient).success) {
      throw new BadRequestError('Customer email is missing or invalid');
    }

    const queuedAt = new Date();
    const invoiceDownloadUrl = this.orderInvoiceService.buildDownloadUrl(
      order.id,
      order.order_code,
    );

    await this.emailService.sendJob({
      to: recipient,
      template: 'order-invoice',
      context: {
        subject: `Invoice ${invoiceNumber} for order ${order.order_code}`,
        orderCode: order.order_code,
        invoiceNumber,
        invoiceIssuedAt: (order.invoice_issued_at ?? queuedAt).toLocaleString(
          'en-GB',
          { dateStyle: 'medium', timeStyle: 'short' },
        ),
        receiverName: order.receiver_name || 'Customer',
        totalAmount: Number(order.total_amount).toFixed(2),
        invoiceDownloadUrl,
      },
      idempotencyKey: `order-invoice:${order.id}:${randomUUID()}`,
    });

    const metadata = this.mergeInvoiceEmailMetadata(order.metadata, {
      lastQueuedAt: queuedAt.toISOString(),
      invoiceNumber,
      lastQueuedBy: {
        userId: actor.id,
        displayName:
          actor.full_name?.trim() || actor.username?.trim() || 'Admin',
      },
      recipient,
    });
    const updatedOrder = await this.orderAdminRepository.updateMetadata(
      order.id,
      metadata,
    );

    this.logger.log({
      event: 'invoice.email_queued_manually',
      orderId: order.id,
      orderCode: order.order_code,
      invoiceNumber,
      actorId: actor.id,
    });

    return {
      order_code: updatedOrder.order_code,
      invoice_number: updatedOrder.invoice_number,
      metadata: updatedOrder.metadata,
    };
  }

  private resolveRecipientEmail(order: {
    email: string | null;
    customer: { email: string | null } | null;
    address: { email: string | null } | null;
  }) {
    return (
      order.email?.trim() ||
      order.customer?.email?.trim() ||
      order.address?.email?.trim() ||
      null
    );
  }

  private mergeInvoiceEmailMetadata(
    currentMetadata: Prisma.JsonValue | null,
    invoiceEmail: {
      lastQueuedAt: string;
      invoiceNumber: string;
      lastQueuedBy: { userId: string; displayName: string };
      recipient: string;
    },
  ): Prisma.InputJsonObject {
    const existingMetadata =
      currentMetadata &&
      typeof currentMetadata === 'object' &&
      !Array.isArray(currentMetadata)
        ? currentMetadata
        : {};

    return {
      ...existingMetadata,
      invoiceEmail,
    } as Prisma.InputJsonObject;
  }
}
