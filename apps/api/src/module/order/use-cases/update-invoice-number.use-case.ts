import { Injectable } from '@nestjs/common';
import { order_status, type User } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from 'app/common/response';
import { UpdateInvoiceNumberDto } from '../dto/update-invoice-number.dto';
import { InvoiceNumberAllocatorService } from '../invoice-number-allocator.service';
import { isInvoiceNumberUniqueViolation } from '../invoice-number.utils';
import { OrderRepository } from '../repository/order.repository';

@Injectable()
export class UpdateInvoiceNumberUseCase {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async execute(orderCode: string, dto: UpdateInvoiceNumberDto, actor: User) {
    const invoiceNumber = dto.invoice_number.trim().toUpperCase();

    try {
      await this.orderRepository.transaction(async (tx) => {
        const order = await this.orderRepository.findByCode(orderCode, tx);

        if (!order) {
          throw new NotFoundError('Order not found');
        }

        const lockedOrder =
          await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
            order.id,
            tx,
          );
        const previousInvoiceNumber = lockedOrder.invoice_number;

        if (
          lockedOrder.status === order_status.CANCELLED &&
          !previousInvoiceNumber
        ) {
          throw new BadRequestError(
            'Cannot issue an invoice number for a cancelled order',
          );
        }

        if (previousInvoiceNumber === invoiceNumber) {
          throw new BadRequestError('Invoice number has not changed');
        }

        const existing = await this.orderRepository.findByInvoiceNumber(
          invoiceNumber,
          tx,
        );

        if (existing) {
          throw new ConflictError('Invoice number already exists');
        }

        await this.invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction(
          invoiceNumber,
          tx,
        );

        await this.orderRepository.updateInvoiceNumber(
          order.id,
          invoiceNumber,
          lockedOrder.invoice_issued_at ?? new Date(),
          tx,
        );
        await this.orderRepository.createInvoiceNumberChange(
          {
            order_id: order.id,
            previous_number: previousInvoiceNumber,
            new_number: invoiceNumber,
            reason:
              dto.reason?.trim() || 'Order/invoice number updated by admin',
            changed_by_id: actor.id,
          },
          tx,
        );
      });
    } catch (error) {
      if (isInvoiceNumberUniqueViolation(error)) {
        throw new ConflictError('Invoice number already exists');
      }

      throw error;
    }

    return this.orderRepository.findAdminByCode(orderCode);
  }
}
