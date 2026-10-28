import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../repositories/order.repository';
import { toCustomerOrder } from '../helpers/invoice-lifecycle';

@Injectable()
export class GetCustomerOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string, customerId: string) {
    const order = await this.orderRepository.findForCustomer(id, customerId);
    return order ? toCustomerOrder(order) : null;
  }

  async executeByCode(orderCode: string, customerId: string) {
    const order = await this.orderRepository.findForCustomerByCode(
      orderCode,
      customerId,
    );
    return order ? toCustomerOrder(order) : null;
  }
}
