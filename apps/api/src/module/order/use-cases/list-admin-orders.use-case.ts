import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../repository/order.repository';
import { INVOICE_STATUS, withInvoiceStatus } from '../invoice-lifecycle';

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

    if (where.invoiceStatus) {
      where.invoice_number =
        where.invoiceStatus === INVOICE_STATUS.ISSUED ? { not: null } : null;
      delete where.invoiceStatus;
    }

    const [data, total] = await this.orderRepository.listAdmin({
      ...query,
      where,
    });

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
