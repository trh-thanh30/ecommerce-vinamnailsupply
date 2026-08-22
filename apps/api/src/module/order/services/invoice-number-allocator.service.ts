import { Injectable, Logger } from '@nestjs/common';
import { order_status, Prisma } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import {
  hasMatchingOrderCodePrefix,
  resolveOrderCodePrefix,
} from '../utils/order-code-prefix';

export type LockedOrderInvoice = {
  id: string;
  order_code: string;
  invoice_number: string | null;
  invoice_issued_at: Date | null;
  status: order_status;
  total_amount: Prisma.Decimal;
};

export type IssuedInvoiceNumber = {
  invoiceNumber: string | null;
  issuedAt: Date | null;
  newlyIssued: boolean;
  skippedReason?: 'ORDER_CANCELLED';
};

@Injectable()
export class InvoiceNumberAllocatorService {
  private readonly logger = new Logger(InvoiceNumberAllocatorService.name);

  constructor(private readonly prisma: PrismaService) {}

  issueForOrder(orderId: string): Promise<IssuedInvoiceNumber> {
    return this.prisma.$transaction((tx) =>
      this.issueForOrderWithTransaction(orderId, tx),
    );
  }

  async issueForOrderWithTransaction(
    orderId: string,
    tx: Prisma.TransactionClient,
  ): Promise<IssuedInvoiceNumber> {
    return this.issueForOrderLifecycleWithTransaction(orderId, tx, false);
  }

  async issueForRefundWithTransaction(
    orderId: string,
    tx: Prisma.TransactionClient,
  ): Promise<IssuedInvoiceNumber> {
    return this.issueForOrderLifecycleWithTransaction(orderId, tx, true);
  }

  async lockOrderForInvoiceWithTransaction(
    orderId: string,
    tx: Prisma.TransactionClient,
  ): Promise<LockedOrderInvoice> {
    const [order] = await tx.$queryRaw<LockedOrderInvoice[]>(Prisma.sql`
      SELECT "id", "order_code", "invoice_number", "invoice_issued_at", "status", "total_amount"
      FROM "order"
      WHERE "id" = ${orderId}::uuid
      FOR UPDATE
    `);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    return order;
  }

  private async issueForOrderLifecycleWithTransaction(
    orderId: string,
    tx: Prisma.TransactionClient,
    allowCancelled: boolean,
  ): Promise<IssuedInvoiceNumber> {
    const order = await this.lockOrderForInvoiceWithTransaction(orderId, tx);

    if (order.invoice_number) {
      this.logger.debug({
        event: 'invoice.issue.idempotent',
        orderId,
        invoiceNumber: order.invoice_number,
      });
      return {
        invoiceNumber: order.invoice_number,
        issuedAt: order.invoice_issued_at,
        newlyIssued: false,
      };
    }

    if (!allowCancelled && order.status === order_status.CANCELLED) {
      this.logger.warn({
        event: 'invoice.issue.skipped_cancelled',
        orderId,
      });
      return {
        invoiceNumber: null,
        issuedAt: null,
        newlyIssued: false,
        skippedReason: 'ORDER_CANCELLED',
      };
    }

    const prefix = resolveOrderCodePrefix(order.order_code);

    if (!prefix) {
      throw new Error(
        `Order ${order.order_code} does not use a supported invoice prefix`,
      );
    }

    let sequence;
    try {
      sequence = await tx.invoiceSequence.update({
        where: { key: prefix },
        data: { current_value: { increment: 1 } },
        select: { current_value: true, padding: true },
      });
    } catch (error) {
      this.logger.error({
        event: 'invoice.sequence.allocation_failed',
        orderId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
    const invoiceNumber = this.formatInvoiceNumber(
      prefix,
      sequence.current_value,
      sequence.padding,
    );
    const issuedAt = new Date();

    try {
      await tx.order.update({
        where: { id: orderId },
        data: {
          invoice_number: invoiceNumber,
          invoice_issued_at: issuedAt,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        this.logger.error({
          event: 'invoice.duplicate_allocation',
          orderId,
          invoiceNumber,
        });
      }
      throw error;
    }

    this.logger.log({
      event: 'invoice.issued',
      orderId,
      invoiceNumber,
      issuedAt: issuedAt.toISOString(),
      reason: allowCancelled ? 'refund_lifecycle' : 'payment_order_lifecycle',
    });

    return { invoiceNumber, issuedAt, newlyIssued: true };
  }

  async syncSequenceWithInvoiceNumberWithTransaction(
    invoiceNumber: string,
    orderCode: string,
    tx: Prisma.TransactionClient,
  ) {
    const expectedPrefix = resolveOrderCodePrefix(orderCode);

    if (!expectedPrefix) {
      throw new Error(
        `Order ${orderCode} does not use a supported invoice prefix`,
      );
    }

    if (!hasMatchingOrderCodePrefix(invoiceNumber, orderCode)) {
      throw new Error(
        `Invoice number ${invoiceNumber} does not match order prefix ${expectedPrefix}`,
      );
    }

    const sequence = await tx.invoiceSequence.findUnique({
      where: { key: expectedPrefix },
      select: { key: true },
    });

    if (!sequence) {
      throw new Error(`Invoice sequence ${expectedPrefix} is not configured`);
    }

    const match = invoiceNumber.match(new RegExp(`^${expectedPrefix}(\\d+)$`));

    if (!match) {
      return false;
    }

    const observedValue = BigInt(match[1]);
    const result = await tx.invoiceSequence.updateMany({
      where: {
        key: expectedPrefix,
        current_value: { lt: observedValue },
      },
      data: { current_value: observedValue },
    });

    if (result.count > 0) {
      this.logger.log({
        event: 'invoice.sequence.synced',
        invoiceNumber,
        observedValue: observedValue.toString(),
      });
    }

    return result.count > 0;
  }

  private formatInvoiceNumber(prefix: string, value: bigint, padding: number) {
    return `${prefix}${value.toString().padStart(padding, '0')}`;
  }
}
