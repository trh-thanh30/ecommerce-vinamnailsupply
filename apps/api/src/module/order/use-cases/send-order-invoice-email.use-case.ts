import { Injectable, Logger } from '@nestjs/common';
import { type User } from '@prisma/client';
import { formatInvoiceDocumentDate } from '@repo/shared/core';
import { EmailService } from 'app/module/email/email.service';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from 'app/common/response';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
import { OrderInvoiceService } from '../services/order-invoice.service';
import { getInvoiceCorrectionRevision } from '../helpers/invoice-correction';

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
    const trackingId = randomUUID();
    const correctionRevision = getInvoiceCorrectionRevision(order.metadata);
    const invoiceDownloadUrl = this.orderInvoiceService.buildDownloadUrl(
      order.id,
      order.order_code,
      correctionRevision,
    );

    const invoiceEmailMetadata = {
      status: 'QUEUED',
      trackingId,
      lastQueuedAt: queuedAt.toISOString(),
      invoiceNumber,
      lastQueuedBy: {
        userId: actor.id,
        displayName:
          actor.full_name?.trim() || actor.username?.trim() || 'Admin',
      },
      recipient,
      ...(correctionRevision ? { revisionId: correctionRevision } : {}),
    };
    const updatedOrder =
      await this.orderAdminRepository.claimInvoiceEmailAttempt(
        order.id,
        invoiceNumber,
        invoiceEmailMetadata,
        correctionRevision,
      );

    if (!updatedOrder) {
      throw new ConflictError(
        'The order changed or an invoice email is already queued. Refresh before retrying',
      );
    }

    try {
      await this.emailService.sendJob({
        to: recipient,
        template: 'order-invoice',
        context: {
          subject: `Invoice ${invoiceNumber} for order ${order.order_code}`,
          orderCode: order.order_code,
          invoiceNumber,
          invoiceDate: formatInvoiceDocumentDate(order, {
            dateStyle: 'medium',
          }),
          receiverName: order.receiver_name || 'Customer',
          totalAmount: Number(order.total_amount).toFixed(2),
          invoiceDownloadUrl,
        },
        idempotencyKey: `order-invoice:${order.id}:${trackingId}`,
        deliveryTracking: {
          type: 'order-invoice',
          orderId: order.id,
          invoiceNumber,
          trackingId,
          revisionId: correctionRevision,
        },
      });
    } catch (error) {
      try {
        await this.orderAdminRepository.updateInvoiceEmailDeliveryMetadata(
          order.id,
          trackingId,
          invoiceNumber,
          {
            status: 'FAILED',
            lastFailedAt: new Date().toISOString(),
          },
        );
      } catch (trackingError) {
        this.logger.error({
          event: 'invoice.email_queue_failure_tracking_failed',
          orderId: order.id,
          invoiceNumber,
          actorId: actor.id,
          reason:
            trackingError instanceof Error
              ? trackingError.name
              : 'UnknownError',
        });
      }
      throw error;
    }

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
}
