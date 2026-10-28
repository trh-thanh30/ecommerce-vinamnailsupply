import { Injectable } from '@nestjs/common';
import { order_status, payment_status } from '@prisma/client';
import { summarizePayments } from '@repo/shared/core';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

@Injectable()
export class HardDeleteAdminOrderUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async execute(orderCode: string): Promise<void> {
    await this.orderAdminRepository.transaction(async (tx) => {
      const order = await this.orderAdminRepository.findHardDeleteContextByCode(
        orderCode,
        tx,
      );

      if (!order) {
        throw new NotFoundError('Order not found');
      }

      const paymentSummary = summarizePayments(
        order.payments,
        order.total_amount,
      );
      const canDelete =
        order.status === order_status.CANCELLED ||
        paymentSummary.status === payment_status.FAILED;

      if (!canDelete) {
        throw new BadRequestError(
          'Only cancelled or failed orders can be permanently deleted',
          'ORDER_HARD_DELETE_NOT_ALLOWED',
          {
            orderCode: order.order_code,
            orderStatus: order.status,
            paymentStatus: paymentSummary.status,
          },
        );
      }

      await this.orderAdminRepository.unlinkOrderItemReviews(order.id, tx);
      await this.orderAdminRepository.hardDeleteById(order.id, tx);
    });
  }
}
