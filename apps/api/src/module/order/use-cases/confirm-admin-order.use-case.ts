import { Injectable } from '@nestjs/common';
import { payment_status } from '@prisma/client';
import { summarizePayments } from '@repo/shared/core';
import { NotFoundError } from 'app/common/response';
import { InvoiceNumberAllocatorService } from '../services/invoice-number-allocator.service';
import { ConfirmAdminOrderDto } from '../dto/confirm-admin-order.dto';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
import {
  assertCanUpdateOrderStatus,
  assertPaymentReadyForFulfillment,
  buildStatusUpdateData,
} from './order-business-rules';
import {
  isCodConfirmationInvoiceTrigger,
  isPaidInvoiceTrigger,
} from './invoice-issuance.policy';
import { ProcessAdminOrderStockUseCase } from './process-admin-order-stock.use-case';

@Injectable()
export class ConfirmAdminOrderUseCase {
  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly processAdminOrderStockUseCase: ProcessAdminOrderStockUseCase,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async execute(orderCode: string, dto: ConfirmAdminOrderDto) {
    await this.orderAdminRepository.transaction(async (tx) => {
      const foundOrder = await this.orderAdminRepository.findForConfirmation(
        orderCode,
        tx,
      );

      if (!foundOrder) {
        throw new NotFoundError('Admin order not found');
      }

      await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
        foundOrder.id,
        tx,
      );
      const order = await this.orderAdminRepository.findForConfirmation(
        orderCode,
        tx,
      );

      if (!order) {
        throw new NotFoundError('Admin order not found');
      }

      assertCanUpdateOrderStatus(order, dto.order_status);

      const latestPayment = order.payments[0];
      const paidAt =
        dto.payment_status === payment_status.PAID
          ? new Date(dto.paid_at || Date.now())
          : null;
      const paymentData = {
        status: dto.payment_status,
        payment_method: dto.payment_method,
        amount: order.total_amount,
        transaction_id: dto.transaction_id?.trim() || null,
        paid_at: paidAt,
      };
      const paymentSummary = summarizePayments(
        order.payments,
        order.total_amount,
      );
      const effectivePayments = paymentSummary.isMixed
        ? order.payments
        : [paymentData];

      assertPaymentReadyForFulfillment(
        dto.order_status,
        effectivePayments,
        order.total_amount,
      );

      if (!paymentSummary.isMixed) {
        if (latestPayment) {
          await this.orderAdminRepository.updatePayment(
            latestPayment.id,
            paymentData,
            tx,
          );
        } else {
          await this.orderAdminRepository.createPayment(
            {
              order_id: order.id,
              ...paymentData,
            },
            tx,
          );
        }
      }

      if (
        this.processAdminOrderStockUseCase.shouldProcess(
          order.status,
          dto.order_status,
        )
      ) {
        await this.processAdminOrderStockUseCase.execute(order, tx);
      }

      await this.orderAdminRepository.updateByCode(
        orderCode,
        buildStatusUpdateData(dto.order_status, order.status, order.metadata),
        tx,
      );

      if (
        (paymentSummary.isMixed
          ? paymentSummary.status === 'PAID'
          : isPaidInvoiceTrigger(dto.payment_status)) ||
        isCodConfirmationInvoiceTrigger(dto.payment_method, dto.order_status)
      ) {
        await this.invoiceNumberAllocator.issueForOrderWithTransaction(
          order.id,
          tx,
        );
      }
    });

    return this.orderAdminRepository.findDetailsByCode(orderCode);
  }
}
