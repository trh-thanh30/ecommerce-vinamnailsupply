import { Injectable, NotFoundException } from '@nestjs/common';
import { order_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

@Injectable()
export class OrderAdminService {
  constructor(private readonly prisma: PrismaService) {}

  private buildStatusUpdateData(status: order_status) {
    const now = new Date();

    switch (status) {
      case order_status.CONFIRMED:
        return {
          status,
          confirmed_at: now,
        };
      case order_status.SHIPPING:
        return {
          status,
          shipped_at: now,
        };
      case order_status.DELIVERED:
        return {
          status,
          delivered_at: now,
        };
      default:
        return { status };
    }
  }

  async findAll(query: {
    where: Record<string, any>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>[];
  }) {
    const { where, skip, take, orderBy } = query;

    // ─── Transform relation filters ─────────────────────────────────────────
    // paymentStatus & paymentMethod live on the Payment table (1-N relation),
    // so we must convert them to a Prisma `some` nested filter.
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
    // ────────────────────────────────────────────────────────────────────────

    const [data, total] = await Promise.all([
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

    return {
      data,
      pagination: {
        total,
        page: Math.floor(skip / take) + 1,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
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
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async findOneByCode(order_code: string) {
    const order = await this.prisma.order.findUnique({
      where: { order_code },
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
    });

    if (!order) {
      throw new NotFoundException(`Order with code ${order_code} not found`);
    }

    return order;
  }

  async updateStatus(id: string, status: order_status) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return this.prisma.order.update({
      where: { id },
      data: this.buildStatusUpdateData(status),
    });
  }

  async updateStatusByCode(order_code: string, status: order_status) {
    const order = await this.prisma.order.findUnique({
      where: { order_code },
    });

    if (!order) {
      throw new NotFoundException(`Order with code ${order_code} not found`);
    }

    return this.prisma.order.update({
      where: { order_code },
      data: this.buildStatusUpdateData(status),
    });
  }

  async getStats() {
    const stats = await this.prisma.order.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
      _sum: {
        total_amount: true,
      },
    });

    const formattedStats = {
      total: 0,
      total_revenue: 0,
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipping: 0,
      delivered: 0,
      cancelled: 0,
      refunded: 0,
    };

    stats.forEach((stat) => {
      const count = stat._count.id;
      const amount = Number(stat._sum.total_amount || 0);

      formattedStats.total += count;
      formattedStats.total_revenue += amount;

      switch (stat.status) {
        case 'PENDING':
          formattedStats.pending = count;
          break;
        case 'CONFIRMED':
          formattedStats.confirmed = count;
          break;
        case 'PROCESSING':
          formattedStats.processing = count;
          break;
        case 'SHIPPING':
          formattedStats.shipping = count;
          break;
        case 'DELIVERED':
          formattedStats.delivered = count;
          break;
        case 'CANCELLED':
          formattedStats.cancelled = count;
          break;
        case 'REFUNDED':
          formattedStats.refunded = count;
          break;
      }
    });

    return formattedStats;
  }
}
