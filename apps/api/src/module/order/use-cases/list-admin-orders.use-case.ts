import { Injectable } from '@nestjs/common';
import { OrderAdminRepository } from '../repositories/order-admin.repository';
import {
  INVOICE_STATUS,
  withInvoiceStatus,
} from '../helpers/invoice-lifecycle';

@Injectable()
export class ListAdminOrdersUseCase {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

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

    if (where.orderCodePrefix) {
      where.order_code = { startsWith: where.orderCodePrefix };
      delete where.orderCodePrefix;
    }

    if (where.invoiceStatus) {
      const invoiceFilter =
        where.invoiceStatus === INVOICE_STATUS.ISSUED
          ? {
              AND: [
                { invoice_number: { not: null } },
                { invoice_number: { not: '' } },
              ],
            }
          : {
              OR: [{ invoice_number: null }, { invoice_number: '' }],
            };
      const existingAnd = Array.isArray(where.AND)
        ? where.AND
        : where.AND
          ? [where.AND]
          : [];
      where.AND = [...existingAnd, invoiceFilter];
      delete where.invoiceStatus;
    }

    const [data, total] = await this.orderAdminRepository.list({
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
