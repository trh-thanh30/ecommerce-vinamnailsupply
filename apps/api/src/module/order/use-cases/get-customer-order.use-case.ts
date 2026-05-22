import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../repository/order.repository';

@Injectable()
export class GetCustomerOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  execute(id: string, customerId: string) {
    return this.orderRepository.findForCustomer(id, customerId);
  }

  executeByCode(orderCode: string, customerId: string) {
    return this.orderRepository.findForCustomerByCode(orderCode, customerId);
  }
}
