import { Injectable, Logger } from '@nestjs/common';
import { order_status, type User } from '@prisma/client';
import { summarizePayments } from '@repo/shared/core';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from 'app/common/response';
import { UpdateInvoiceNumberDto } from '../dto/update-invoice-number.dto';
import { withInvoiceStatus } from '../helpers/invoice-lifecycle';
import { InvoiceNumberAllocatorService } from '../services/invoice-number-allocator.service';
import { isInvoiceNumberUniqueViolation } from '../utils/invoice-number.utils';
import { OrderAdminRepository } from '../repository/order-admin.repository';
import {
  hasMatchingOrderCodePrefix,
  resolveOrderCodePrefix,
} from '../utils/order-code-prefix';

@Injectable()
export class UpdateInvoiceNumberUseCase {
  private readonly logger = new Logger(UpdateInvoiceNumberUseCase.name);

  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async execute(orderCode: string, dto: UpdateInvoiceNumberDto, actor: User) {
    const invoiceNumber = dto.invoice_number.trim().toUpperCase();
    let wasManualIssue = false;

    try {
      await this.orderAdminRepository.transaction(async (tx) => {
        const order = await this.orderAdminRepository.findByCode(orderCode, tx);

        if (!order) {
          throw new NotFoundError('Order not found');
        }

        if (!hasMatchingOrderCodePrefix(invoiceNumber, order.order_code)) {
          throw new BadRequestError(
            `Invoice number must start with ${resolveOrderCodePrefix(order.order_code)} to match order ${order.order_code}`,
          );
        }

        const lockedOrder =
          await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
            order.id,
            tx,
          );
        const previousInvoiceNumber = lockedOrder.invoice_number;
        const isManualIssue = !previousInvoiceNumber;
        wasManualIssue = isManualIssue;

        if (isManualIssue && lockedOrder.status === order_status.CANCELLED) {
          throw new BadRequestError(
            'Cannot issue an invoice number for a cancelled order',
          );
        }

        if (isManualIssue) {
          const payments =
            await this.orderAdminRepository.findPaymentsForInvoicePolicy(
              order.id,
              tx,
            );
          const paymentSummary = summarizePayments(
            payments,
            order.total_amount,
          );

          if (paymentSummary.status === 'FAILED') {
            throw new BadRequestError(
              'Cannot issue an invoice number for an order with failed payment',
            );
          }
        }

        if (previousInvoiceNumber === invoiceNumber) {
          throw new BadRequestError('Invoice number has not changed');
        }

        const existing = await this.orderAdminRepository.findByInvoiceNumber(
          invoiceNumber,
          tx,
        );

        if (existing) {
          throw new ConflictError('Invoice number already exists');
        }

        await this.invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction(
          invoiceNumber,
          order.order_code,
          tx,
        );

        await this.orderAdminRepository.updateInvoiceNumber(
          order.id,
          invoiceNumber,
          lockedOrder.invoice_issued_at ?? new Date(),
          tx,
        );
        await this.orderAdminRepository.createInvoiceNumberChange(
          {
            order_id: order.id,
            previous_number: previousInvoiceNumber,
            new_number: invoiceNumber,
            reason:
              dto.reason?.trim() ||
              (isManualIssue
                ? 'Invoice number manually issued by admin'
                : 'Invoice number updated by admin'),
            changed_by_id: actor.id,
          },
          tx,
        );
      });
    } catch (error) {
      if (isInvoiceNumberUniqueViolation(error)) {
        this.logger.error({
          event: 'invoice.duplicate_manual_assignment',
          orderCode,
          invoiceNumber,
          actorId: actor.id,
        });
        throw new ConflictError('Invoice number already exists');
      }

      throw error;
    }

    const updatedOrder =
      await this.orderAdminRepository.findDetailsByCode(orderCode);
    this.logger.log({
      event: wasManualIssue
        ? 'invoice.issued_manually'
        : 'invoice.number_edited',
      orderId: updatedOrder?.id,
      orderCode,
      invoiceNumber,
      actorId: actor.id,
      source: 'admin_order_detail',
    });
    return updatedOrder ? withInvoiceStatus(updatedOrder) : updatedOrder;
  }
}
