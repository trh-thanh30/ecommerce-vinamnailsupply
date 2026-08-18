import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderRepository } from '../repository/order.repository';
import { withInvoiceStatus } from '../helpers/invoice-lifecycle';

@Injectable()
export class GetAdminOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async byId(id: string) {
    const order = await this.orderRepository.findAdminById(id);

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return withInvoiceStatus(order);
  }

  async byCode(orderCode: string) {
    const order = await this.orderRepository.findAdminByCode(orderCode);

    if (!order) {
      throw new NotFoundException(`Order with code ${orderCode} not found`);
    }

    return withInvoiceStatus(order);
  }
}
