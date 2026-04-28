import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../repository/order.repository';

@Injectable()
export class ListAdminOrdersUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(query: {
    where: Record<string, any>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>[];
  }) {
    const where = { ...query.where };
    const paymentsFilter: Record<string, any> = {};

    if (where.paymentStatus) {
      paymentsFilter.status = where.paymentStatus;
      delete where.paymentStatus;
    }

    if (where.paymentMethod) {
      paymentsFilter.payment_method = where.paymentMethod;
      delete where.paymentMethod;
    }

    if (Object.keys(paymentsFilter).length > 0) {
      where.payments = { some: paymentsFilter };
    }

    const [data, total] = await this.orderRepository.listAdmin({
      ...query,
      where,
    });

    return {
      data,
      pagination: {
        total,
        page: Math.floor(query.skip / query.take) + 1,
        limit: query.take,
        totalPages: Math.ceil(total / query.take),
      },
    };
  }
}
