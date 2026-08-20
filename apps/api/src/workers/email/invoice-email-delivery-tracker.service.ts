import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import type { OrderInvoiceEmailDeliveryTracking } from 'module/email/email-job.types';

@Injectable()
export class InvoiceEmailDeliveryTrackerService {
  private readonly logger = new Logger(InvoiceEmailDeliveryTrackerService.name);

  constructor(private readonly prisma: PrismaService) {}

  async markSent(tracking: OrderInvoiceEmailDeliveryTracking) {
    await this.updateCurrentAttempt(
      tracking,
      { status: 'SENT', lastSentAt: new Date().toISOString() },
      'invoice.email_marked_sent',
    );
  }

  async markFailed(tracking: OrderInvoiceEmailDeliveryTracking) {
    await this.updateCurrentAttempt(
      tracking,
      { status: 'FAILED', lastFailedAt: new Date().toISOString() },
      'invoice.email_marked_failed',
    );
  }

  private async updateCurrentAttempt(
    tracking: OrderInvoiceEmailDeliveryTracking,
    patch: Prisma.InputJsonObject,
    event: string,
  ) {
    try {
      const metadataPatch = JSON.stringify(patch);
      const updatedRows = await this.prisma.$executeRaw(Prisma.sql`
        UPDATE "order"
        SET
          "metadata" = jsonb_set(
            COALESCE("metadata", '{}'::jsonb),
            '{invoiceEmail}',
            COALESCE("metadata"->'invoiceEmail', '{}'::jsonb) || CAST(${metadataPatch} AS jsonb),
            true
          ),
          "updated_at" = NOW()
        WHERE "id" = ${tracking.orderId}::uuid
          AND "metadata"->'invoiceEmail'->>'trackingId' = ${tracking.trackingId}
          AND "metadata"->'invoiceEmail'->>'invoiceNumber' = ${tracking.invoiceNumber}
      `);

      if (updatedRows === 0) {
        this.logger.warn({
          event: 'invoice.email_delivery_update_skipped_stale',
          orderId: tracking.orderId,
          invoiceNumber: tracking.invoiceNumber,
          trackingId: tracking.trackingId,
        });
        return;
      }

      this.logger.log({
        event,
        orderId: tracking.orderId,
        invoiceNumber: tracking.invoiceNumber,
        trackingId: tracking.trackingId,
      });
    } catch (error) {
      // Delivery has already been attempted. Tracking failure must not resend the email.
      this.logger.error({
        event: 'invoice.email_delivery_tracking_failed',
        orderId: tracking.orderId,
        invoiceNumber: tracking.invoiceNumber,
        trackingId: tracking.trackingId,
        reason: error instanceof Error ? error.name : 'UnknownError',
      });
    }
  }
}
