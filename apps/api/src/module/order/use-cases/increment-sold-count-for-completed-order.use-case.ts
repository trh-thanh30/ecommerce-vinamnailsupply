import { Injectable } from '@nestjs/common';
import { Prisma, order_status } from '@prisma/client';
import { OrderRepository } from '../repositories/order.repository';

@Injectable()
export class IncrementSoldCountForCompletedOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(
    orderId: string,
    nextStatus: order_status,
    tx: Prisma.TransactionClient,
  ) {
    if (nextStatus !== order_status.DELIVERED) {
      return;
    }

    const paidPayment = await this.orderRepository.findPaidPayment(orderId, tx);

    if (!paidPayment) {
      return;
    }

    const orderItems = await this.orderRepository.findOrderItemsForSoldCount(
      orderId,
      tx,
    );

    for (const item of orderItems) {
      if (item.product_id) {
        await this.orderRepository.incrementProductSoldCount(
          item.product_id,
          item.quantity,
          tx,
        );
      }

      if (item.combo_id) {
        await this.orderRepository.incrementComboSoldCount(
          item.combo_id,
          item.quantity,
          tx,
        );
      }
    }
  }
}
