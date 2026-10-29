import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
import { withInvoiceStatus } from '../helpers/invoice-lifecycle';

@Injectable()
export class GetAdminOrderUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async byId(id: string) {
    const order = await this.orderAdminRepository.findDetailsById(id);

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return withInvoiceStatus(order);
  }

  async byCode(orderCode: string) {
    const order = await this.orderAdminRepository.findDetailsByCode(orderCode);

    if (!order) {
      throw new NotFoundException(`Order with code ${orderCode} not found`);
    }

    return withInvoiceStatus(order);
  }
}
