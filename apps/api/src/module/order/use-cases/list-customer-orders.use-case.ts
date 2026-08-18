import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../repository/order.repository';
import { withInvoiceStatus } from '../helpers/invoice-lifecycle';

@Injectable()
export class ListCustomerOrdersUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(
    customerId: string,
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
  ) {
    const [data, total] = await this.orderRepository.listForCustomer(
      customerId,
      query,
    );

    return {
      data: data.map(withInvoiceStatus),
      pagination: {
        total,
        page: Math.floor(query.skip / query.take) + 1,
        limit: query.take,
        totalPages: Math.ceil(total / query.take),
      },
    };
  }
}
