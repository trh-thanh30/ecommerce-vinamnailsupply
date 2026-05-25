import { Injectable } from '@nestjs/common';
import { Prisma, payment_status, user_role, user_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findLastOrderCode(prefix: string) {
    return this.prisma.order.findFirst({
      where: {
        order_code: {
          startsWith: prefix,
        },
      },
      orderBy: {
        order_code: 'desc',
      },
    });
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

  listAdmin(query: {
    where: Record<string, any>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>[];
  }) {
    const { where, skip, take, orderBy } = query;

    return Promise.all([
      this.prisma.order.findMany({
        where,
        take,
        skip,
        orderBy,
        include: {
          items: true,
          payments: {
            orderBy: {
              created_at: 'desc',
            },
          },
          customer: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  full_name: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);
  }

  findAdminById(id: string) {
    return this.prisma.order.findUnique({
      where: { id },
      include: this.adminOrderInclude(),
    });
  }

  findAdminByCode(orderCode: string) {
    return this.prisma.order.findUnique({
      where: { order_code: orderCode },
      include: this.adminOrderInclude(),
    });
  }

  findById(id: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { id },
    });
  }

  findByCode(orderCode: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { order_code: orderCode },
    });
  }

  updateById(
    id: string,
    data: Prisma.OrderUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.order.update({ where: { id }, data });
  }

  updateByCode(
    orderCode: string,
    data: Prisma.OrderUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.order.update({ where: { order_code: orderCode }, data });
  }

  groupStats() {
    return this.prisma.order.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
      _sum: {
        total_amount: true,
      },
    });
  }

  groupRefundStats() {
    return this.prisma.order.groupBy({
      by: ['refund_status'],
      _count: {
        id: true,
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
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
          take: 1,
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
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
          take: 1,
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
        items: true,
        payments: {
          orderBy: { created_at: 'desc' },
          take: 1,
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

  findActiveAdminEmails() {
    return this.prisma.user.findMany({
      where: {
        role: user_role.ADMIN,
        status: user_status.ACTIVE,
      },
      select: {
        email: true,
      },
    });
  }

  private adminOrderInclude() {
    return {
      items: true,
      payments: {
        orderBy: {
          created_at: 'desc' as const,
        },
      },
      refunds: {
        orderBy: {
          created_at: 'desc' as const,
        },
        include: {
          items: true,
        },
      },
      customer: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              full_name: true,
            },
          },
        },
      },
    };
  }
}
