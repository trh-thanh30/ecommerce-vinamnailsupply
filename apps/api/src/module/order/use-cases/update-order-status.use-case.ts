import { Injectable, NotFoundException } from '@nestjs/common';
import { order_status } from '@prisma/client';
import { OrderRepository } from '../repository/order.repository';
import {
  assertCanUpdateOrderStatus,
  buildStatusUpdateData,
} from './order-business-rules';
import { IncrementSoldCountForCompletedOrderUseCase } from './increment-sold-count-for-completed-order.use-case';

@Injectable()
export class UpdateOrderStatusUseCase {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly incrementSoldCountUseCase: IncrementSoldCountForCompletedOrderUseCase,
  ) {}

  async byId(id: string, status: order_status) {
    const order = await this.orderRepository.findById(id);

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    assertCanUpdateOrderStatus(order, status);

    return this.orderRepository.transaction(async (tx) => {
      const updatedOrder = await this.orderRepository.updateById(
        id,
        buildStatusUpdateData(status),
        tx,
      );

      if (order.status !== order_status.DELIVERED) {
        await this.incrementSoldCountUseCase.execute(
          updatedOrder.id,
          status,
          tx,
        );
      }

      return updatedOrder;
    });
  }

  async byCode(orderCode: string, status: order_status) {
    const order = await this.orderRepository.findByCode(orderCode);

    if (!order) {
      throw new NotFoundException(`Order with code ${orderCode} not found`);
    }

    assertCanUpdateOrderStatus(order, status);

    return this.orderRepository.transaction(async (tx) => {
      const updatedOrder = await this.orderRepository.updateByCode(
        orderCode,
        buildStatusUpdateData(status),
        tx,
      );

      if (order.status !== order_status.DELIVERED) {
        await this.incrementSoldCountUseCase.execute(
          updatedOrder.id,
          status,
          tx,
        );
      }

      return updatedOrder;
    });
  }
}
