import { Injectable } from '@nestjs/common';
import { order_status, payment_method, payment_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { InvoiceNumberAllocatorService } from '../services/invoice-number-allocator.service';
import { AdminOrderCheckoutSessionService } from '../services/admin-order-checkout-session.service';
import { UpdateOrderPaymentDto } from '../dto/update-order-payment.dto';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
import { isPaidInvoiceTrigger } from './invoice-issuance.policy';

@Injectable()
export class UpdateOrderPaymentUseCase {
  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
    private readonly checkoutSessionService: AdminOrderCheckoutSessionService,
  ) {}

  async byCode(orderCode: string, dto: UpdateOrderPaymentDto) {
    await this.orderAdminRepository.transaction(async (tx) => {
      const foundOrder = await this.orderAdminRepository.findForPayment(
        orderCode,
        tx,
      );

      if (!foundOrder) {
        throw new NotFoundError('Order not found');
      }

      const lockedOrder =
        await this.invoiceNumberAllocator.lockOrderForInvoiceWithTransaction(
          foundOrder.id,
          tx,
        );
      const order = await this.orderAdminRepository.findForPayment(
        orderCode,
        tx,
      );

      if (!order) {
        throw new NotFoundError('Order not found');
      }

      const latestPayment = order.payments[0];
      const activePaymentCount = latestPayment?.group_ref
        ? order.payments.filter(
            (payment) => payment.group_ref === latestPayment.group_ref,
          ).length
        : latestPayment
          ? 1
          : 0;

      if (activePaymentCount > 1) {
        throw new BadRequestError(
          'Mixed payment breakdown cannot be updated after order creation',
        );
      }
      const nextMethod =
        dto.payment_method ||
        latestPayment?.payment_method ||
        payment_method.CASH_ON_DELIVERY;
      const paidAt =
        dto.payment_status === payment_status.PAID
          ? new Date(dto.paid_at || Date.now())
          : null;
      const paymentLinkInvalidation =
        latestPayment &&
        nextMethod === payment_method.STRIPE &&
        dto.payment_status === payment_status.PAID
          ? await this.checkoutSessionService.invalidateForManualSettlement(
              latestPayment,
            )
          : {};
      const paymentData = {
        status: dto.payment_status,
        payment_method: nextMethod,
        amount: order.total_amount,
        transaction_id: dto.transaction_id?.trim() || null,
        paid_at: paidAt,
        ...paymentLinkInvalidation,
      };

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

      if (
        isPaidInvoiceTrigger(dto.payment_status) &&
        lockedOrder.status !== order_status.CANCELLED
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
