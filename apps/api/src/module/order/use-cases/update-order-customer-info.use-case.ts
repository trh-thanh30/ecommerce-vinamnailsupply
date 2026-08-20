import { Injectable } from '@nestjs/common';
import {
  order_refund_summary_status,
  order_status,
  Prisma,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { UpdateOrderCustomerInfoDto } from '../dto/update-order-customer-info.dto';
import { OrderAdminRepository } from '../repository/order-admin.repository';

@Injectable()
export class UpdateOrderCustomerInfoUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async execute(orderCode: string, dto: UpdateOrderCustomerInfoDto) {
    const order = await this.orderAdminRepository.findByCode(orderCode);

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (
      order.status === order_status.CANCELLED ||
      order.status === order_status.DELIVERED
    ) {
      throw new BadRequestError(
        'Completed or cancelled orders cannot be edited',
      );
    }

    if (order.refund_status === order_refund_summary_status.REFUNDED) {
      throw new BadRequestError('Fully refunded orders cannot be edited');
    }

    const data: Prisma.OrderUpdateInput = {};
    this.assignIfProvided(data, dto, 'receiver_name');
    this.assignIfProvided(data, dto, 'email');
    this.assignIfProvided(data, dto, 'receiver_phone');
    this.assignIfProvided(data, dto, 'shipping_address');
    this.assignIfProvided(data, dto, 'zip_code');
    this.assignIfProvided(data, dto, 'note');

    await this.orderAdminRepository.updateByCode(orderCode, data);

    return this.orderAdminRepository.findDetailsByCode(orderCode);
  }

  private assignIfProvided(
    data: Prisma.OrderUpdateInput,
    dto: UpdateOrderCustomerInfoDto,
    key: keyof UpdateOrderCustomerInfoDto,
  ) {
    if (!Object.prototype.hasOwnProperty.call(dto, key)) return;

    const value = dto[key];
    data[key] = typeof value === 'string' ? value.trim() || null : null;
  }
}
