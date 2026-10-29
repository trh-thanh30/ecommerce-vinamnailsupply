import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { getAdminOrderEditCapability } from '../helpers/admin-order-edit.policy';
import { withInvoiceStatus } from '../helpers/invoice-lifecycle';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

@Injectable()
export class GetAdminOrderEditUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async execute(orderCode: string) {
    const order = await this.orderAdminRepository.findDetailsByCode(orderCode);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    return {
      order: withInvoiceStatus(order),
      capability: getAdminOrderEditCapability(order),
    };
  }
}
