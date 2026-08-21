import { Injectable } from '@nestjs/common';
import { Prisma, payment_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async acquireOrderCodeAllocationLock(client: Prisma.TransactionClient) {
    await client.$queryRaw<Array<{ acquired: boolean }>>(Prisma.sql`
      SELECT pg_advisory_xact_lock(
        hashtext('order-code-allocation')
      ) IS NULL AS acquired
    `);
  }

  async findSmallestAvailableOrderNumbers(
    prefix: string,
    count: number,
    client: Prisma.TransactionClient,
  ) {
    const rows = await client.$queryRaw<Array<{ value: bigint }>>(Prisma.sql`
      WITH canonical_suffixes AS (
        SELECT substring(
          "order_code" FROM char_length(${prefix}) + 1
        ) AS value
        FROM "order"
        WHERE left("order_code", char_length(${prefix})) = ${prefix}
      ),
      used_numbers AS (
        SELECT DISTINCT value::bigint AS value
        FROM canonical_suffixes
        WHERE value ~ '^[0-9]+$'
          AND value::numeric > 0
      ),
      upper_bound AS (
        SELECT COUNT(*)::bigint + ${count}::bigint AS value
        FROM used_numbers
      )
      SELECT candidate AS value
      FROM upper_bound
      CROSS JOIN LATERAL generate_series(
        1::bigint,
        upper_bound.value
      ) AS candidates(candidate)
      LEFT JOIN used_numbers ON used_numbers.value = candidate
      WHERE used_numbers.value IS NULL
      ORDER BY candidate ASC
      LIMIT ${count}
    `);

    return rows.map(({ value }) => Number(value));
  }

  findCustomerTier(customerId: string, client: DbClient = this.prisma) {
    return client.customer.findUnique({
      where: { id: customerId },
      select: { customer_tier: true },
    });
  }

  create(
    data: Prisma.OrderUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.order.create({ data });
  }

  listForCustomer(
    customerId: string,
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
  ) {
    const { where, skip, take, orderBy } = query;
    const finalWhere = {
      ...where,
      customer_id: customerId,
    };

    return Promise.all([
      this.prisma.order.findMany({
        where: finalWhere,
        take,
        skip,
        orderBy,
        include: {
          items: {
            orderBy: { position: 'asc' },
            include: {
              product: {
                select: {
                  slug: true,
                },
              },
            },
          },
          payments: {
            orderBy: {
              created_at: 'desc',
            },
          },
          refunds: {
            orderBy: {
              created_at: 'desc',
            },
            include: {
              items: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where: finalWhere }),
    ]);
  }

  findForCustomer(id: string, customerId: string) {
    return this.prisma.order.findUnique({
      where: { id, customer_id: customerId },
      include: {
        items: {
          orderBy: { position: 'asc' },
          include: {
            product: {
              select: {
                slug: true,
              },
            },
          },
        },
        payments: {
          orderBy: {
            created_at: 'desc',
          },
        },
        refunds: {
          orderBy: {
            created_at: 'desc',
          },
          include: {
            items: true,
          },
        },
      },
    });
  }

  findForCustomerByCode(orderCode: string, customerId: string) {
    return this.prisma.order.findFirst({
      where: { order_code: orderCode, customer_id: customerId },
      include: {
        items: {
          orderBy: { position: 'asc' },
          include: {
            product: {
              select: {
                slug: true,
              },
            },
          },
        },
        payments: {
          orderBy: {
            created_at: 'desc',
          },
        },
        refunds: {
          orderBy: {
            created_at: 'desc',
          },
          include: {
            items: true,
          },
        },
      },
    });
  }

  findPaidPayment(orderId: string, client: DbClient = this.prisma) {
    return client.payment.findFirst({
      where: { order_id: orderId, status: payment_status.PAID },
      select: { id: true },
    });
  }

  findOrderItemsForSoldCount(orderId: string, client: DbClient = this.prisma) {
    return client.orderItem.findMany({
      where: { order_id: orderId },
      select: {
        product_id: true,
        combo_id: true,
        quantity: true,
      },
    });
  }

  incrementProductSoldCount(
    productId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.product.update({
      where: { id: productId },
      data: { sold_count: { increment: quantity } },
    });
  }

  incrementComboSoldCount(
    comboId: string,
    quantity: number,
    client: DbClient = this.prisma,
  ) {
    return client.combo.update({
      where: { id: comboId },
      data: { sold_count: { increment: quantity } },
    });
  }

  findForNotification(orderId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        address: true,
        customer: true,
        items: { orderBy: { position: 'asc' } },
        payments: {
          orderBy: { created_at: 'desc' },
        },
      },
    });
  }

  findRefundForNotification(refundId: string) {
    return this.prisma.orderRefund.findUnique({
      where: { id: refundId },
      include: {
        order: {
          include: {
            address: true,
            customer: true,
            payments: {
              orderBy: { created_at: 'desc' },
            },
          },
        },
        payment: true,
        items: {
          include: {
            order_item: true,
          },
        },
      },
    });
  }

  findInvoiceByCode(orderCode: string) {
    return this.prisma.order.findUnique({
      where: { order_code: orderCode },
      include: {
        address: true,
        items: { orderBy: { position: 'asc' } },
        payments: {
          orderBy: { created_at: 'desc' },
        },
        customer: {
          include: {
            user: {
              select: {
                full_name: true,
              },
            },
          },
        },
      },
    });
  }

  findInvoiceByCodeForCustomer(orderCode: string, customerId: string) {
    return this.prisma.order.findFirst({
      where: { order_code: orderCode, customer_id: customerId },
      include: {
        address: true,
        items: { orderBy: { position: 'asc' } },
        payments: {
          orderBy: { created_at: 'desc' },
        },
        customer: {
          include: {
            user: {
              select: {
                full_name: true,
              },
            },
          },
        },
      },
    });
  }
}
