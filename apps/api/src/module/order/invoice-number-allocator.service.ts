import { Injectable } from '@nestjs/common';
import { order_status, Prisma } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';

const DEFAULT_INVOICE_SEQUENCE_KEY = 'default';

export type LockedOrderInvoice = {
  id: string;
  invoice_number: string | null;
  invoice_issued_at: Date | null;
  status: order_status;
};

export type IssuedInvoiceNumber = {
  invoiceNumber: string | null;
  issuedAt: Date | null;
  newlyIssued: boolean;
  skippedReason?: 'ORDER_CANCELLED';
};

@Injectable()
export class InvoiceNumberAllocatorService {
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
      SELECT "id", "invoice_number", "invoice_issued_at", "status"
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
      return {
        invoiceNumber: order.invoice_number,
        issuedAt: order.invoice_issued_at,
        newlyIssued: false,
      };
    }

    if (!allowCancelled && order.status === order_status.CANCELLED) {
      return {
        invoiceNumber: null,
        issuedAt: null,
        newlyIssued: false,
        skippedReason: 'ORDER_CANCELLED',
      };
    }

    const sequence = await tx.invoiceSequence.update({
      where: { key: DEFAULT_INVOICE_SEQUENCE_KEY },
      data: { current_value: { increment: 1 } },
      select: { prefix: true, current_value: true, padding: true },
    });
    const invoiceNumber = this.formatInvoiceNumber(
      sequence.prefix,
      sequence.current_value,
      sequence.padding,
    );
    const issuedAt = new Date();

    await tx.order.update({
      where: { id: orderId },
      data: {
        invoice_number: invoiceNumber,
        invoice_issued_at: issuedAt,
      },
    });

    return { invoiceNumber, issuedAt, newlyIssued: true };
  }

  async syncSequenceWithInvoiceNumberWithTransaction(
    invoiceNumber: string,
    tx: Prisma.TransactionClient,
  ) {
    const sequence = await tx.invoiceSequence.findUnique({
      where: { key: DEFAULT_INVOICE_SEQUENCE_KEY },
      select: { prefix: true },
    });

    if (!sequence) {
      throw new Error('Default invoice sequence is not configured');
    }

    const escapedPrefix = sequence.prefix.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&',
    );
    const match = invoiceNumber.match(new RegExp(`^${escapedPrefix}(\\d+)$`));

    if (!match) {
      return false;
    }

    const observedValue = BigInt(match[1]);
    const result = await tx.invoiceSequence.updateMany({
      where: {
        key: DEFAULT_INVOICE_SEQUENCE_KEY,
        current_value: { lt: observedValue },
      },
      data: { current_value: observedValue },
    });

    return result.count > 0;
  }

  private formatInvoiceNumber(prefix: string, value: bigint, padding: number) {
    return `${prefix}${value.toString().padStart(padding, '0')}`;
  }
}
