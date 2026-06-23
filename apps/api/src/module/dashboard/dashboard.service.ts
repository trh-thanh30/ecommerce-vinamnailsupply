import { Injectable } from '@nestjs/common';
import { order_status, Prisma, product_status } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import dayjs, { Dayjs, ManipulateType } from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

type DashboardPeriod = 'day' | 'week' | 'month' | 'year';
type ChartPrecision = 'hour' | 'day' | 'month';
type GroupedChartPoint = {
  date: string;
  revenue: number;
  orders: number;
  customers: number;
  products: number;
};

const DASHBOARD_PERIODS: DashboardPeriod[] = ['day', 'week', 'month', 'year'];
const CHART_PRECISIONS: ChartPrecision[] = ['hour', 'day', 'month'];
const DEFAULT_LIST_LIMIT = 10;
const DEFAULT_LOW_STOCK_LIMIT = 5;
const MAX_LIST_LIMIT = 100;

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(period: string = 'month') {
    const normalizedPeriod = this.normalizePeriod(period);
    const now = dayjs();
    const { currentStart, previousStart } = this.getPeriodBoundaries(
      normalizedPeriod,
      now,
    );

    const [currentStats, previousStats] = await Promise.all([
      this.getPeriodStats(currentStart.toDate(), now.toDate()),
      this.getPeriodStats(previousStart.toDate(), currentStart.toDate()),
    ]);

    return {
      period: normalizedPeriod,
      stats: [
        this.formatStat(
          'Total Revenue',
          currentStats.revenue,
          previousStats.revenue,
          '',
        ),
        this.formatStat(
          'Total Orders',
          currentStats.orders,
          previousStats.orders,
          '',
        ),
        this.formatStat(
          'New Customers',
          currentStats.customers,
          previousStats.customers,
          '',
        ),
        this.formatStat(
          'New Active Products',
          currentStats.products,
          previousStats.products,
          '',
        ),
      ],
    };
  }

  async getChartData(from: Date, to: Date, precision: ChartPrecision = 'day') {
    const normalizedPrecision = this.normalizePrecision(precision);
    const { fromDate, toDate } = this.validateDateRange(from, to);

    const orderWhere = this.getCompletedOrderWhere(fromDate, toDate);
    const customerWhere = { created_at: { gte: fromDate, lte: toDate } };
    const productWhere = {
      created_at: { gte: fromDate, lte: toDate },
      status: product_status.ACTIVE,
    };

    const [
      orders,
      customers,
      products,
      orderSummary,
      latestCustomerCount,
      latestProductCount,
    ] = await Promise.all([
      this.prisma.order.findMany({
        where: orderWhere,
        select: {
          created_at: true,
          total_amount: true,
        },
      }),
      this.prisma.customer.findMany({
        where: customerWhere,
        select: { created_at: true },
      }),
      this.prisma.product.findMany({
        where: productWhere,
        select: { created_at: true },
      }),
      this.prisma.order.aggregate({
        where: orderWhere,
        _sum: { total_amount: true },
        _count: { id: true },
      }),
      this.prisma.customer.count({
        where: customerWhere,
      }),
      this.prisma.product.count({
        where: productWhere,
      }),
    ]);

    const groupedData = this.initializeChartBuckets(
      dayjs(fromDate),
      dayjs(toDate),
      normalizedPrecision,
    );

    for (const order of orders) {
      const key = this.formatChartKey(order.created_at, normalizedPrecision);
      if (!groupedData[key]) {
        continue;
      }

      groupedData[key].revenue += Number(order.total_amount);
      groupedData[key].orders += 1;
    }

    for (const customer of customers) {
      const key = this.formatChartKey(customer.created_at, normalizedPrecision);
      if (groupedData[key]) {
        groupedData[key].customers += 1;
      }
    }

    for (const product of products) {
      const key = this.formatChartKey(product.created_at, normalizedPrecision);
      if (groupedData[key]) {
        groupedData[key].products += 1;
      }
    }

    return {
      range: {
        from: fromDate.toISOString(),
        to: toDate.toISOString(),
        precision: normalizedPrecision,
      },
      data: Object.values(groupedData),
      summary: {
        totalRevenue: Number(orderSummary._sum.total_amount ?? 0),
        totalOrders: orderSummary._count.id,
        latestCustomerCount,
        latestProductCount,
      },
    };
  }

  async getLowStock(limit?: number | string) {
    const safeLimit = this.normalizeLimit(limit, DEFAULT_LOW_STOCK_LIMIT);

    const inventoryItems = await this.prisma.inventory.findMany({
      where: {
        is_tracking: true,
        OR: [
          { product: { is_deleted: false } },
          { variant: { is_deleted: false } },
        ],
      },
      orderBy: [{ quantity: 'asc' }, { updated_at: 'asc' }],
      take: safeLimit * 3,
      select: {
        quantity: true,
        min_quantity: true,
        product: {
          select: {
            name: true,
            sku: true,
            images: true,
          },
        },
        variant: {
          select: {
            name: true,
            sku: true,
            image_url: true,
            product: {
              select: {
                name: true,
                images: true,
              },
            },
          },
        },
      },
    });

    const lowStockItems = inventoryItems
      .filter((item) => item.quantity <= item.min_quantity)
      .slice(0, safeLimit);

    return {
      products: lowStockItems.map((item) => {
        const productName =
          item.variant?.product.name ?? item.product?.name ?? 'Unknown Product';
        const variantName = item.variant?.name;

        return {
          name: variantName ? `${productName} - ${variantName}` : productName,
          sku: item.variant?.sku ?? item.product?.sku ?? null,
          stock: item.quantity,
          minStock: item.min_quantity,
          status: item.quantity <= 0 ? 'OUT_OF_STOCK' : 'CRITICAL',
          image:
            item.variant?.image_url ??
            item.variant?.product.images?.[0] ??
            item.product?.images?.[0] ??
            null,
        };
      }),
    };
  }

  async getRecentOrders(limit?: number | string) {
    const safeLimit = this.normalizeLimit(limit, DEFAULT_LIST_LIMIT);

    const orders = await this.prisma.order.findMany({
      take: safeLimit,
      orderBy: { created_at: 'desc' },
      select: {
        order_code: true,
        receiver_name: true,
        total_amount: true,
        status: true,
        created_at: true,
        customer: {
          select: {
            email: true,
          },
        },
      },
    });

    return {
      orders: orders.map((order) => ({
        id: order.order_code,
        customer: order.receiver_name || 'Walk-in customer',
        email: order.customer?.email || '',
        amount: Number(order.total_amount),
        status: order.status,
        date: dayjs(order.created_at).format('YYYY-MM-DD'),
      })),
    };
  }

  async getTopProducts(
    sortBy: 'revenue' | 'sales' = 'revenue',
    limit?: number | string,
  ) {
    const normalizedSort = sortBy === 'sales' ? 'sales' : 'revenue';
    const safeLimit = this.normalizeLimit(limit, DEFAULT_LOW_STOCK_LIMIT);

    const topItems = await this.prisma.orderItem.groupBy({
      by: ['product_id'],
      where: {
        product_id: { not: null },
        order: {
          status: {
            not: order_status.CANCELLED,
          },
        },
      },
      _sum: {
        total_price: true,
        quantity: true,
      },
      orderBy:
        normalizedSort === 'revenue'
          ? { _sum: { total_price: 'desc' } }
          : { _sum: { quantity: 'desc' } },
      take: safeLimit,
    });

    const productIds = topItems
      .map((item) => item.product_id)
      .filter((productId): productId is string => Boolean(productId));

    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
      },
      select: {
        id: true,
        name: true,
        images: true,
        category: {
          select: {
            name: true,
          },
        },
      },
    });

    const productMap = new Map(
      products.map((product) => [product.id, product]),
    );

    return {
      sortBy: normalizedSort,
      products: topItems
        .map((item) => {
          if (!item.product_id) {
            return null;
          }

          const product = productMap.get(item.product_id);
          if (!product) {
            return null;
          }

          return {
            productId: product.id,
            name: product.name,
            category: product.category?.name ?? 'Uncategorized',
            revenue: Number(item._sum.total_price ?? 0),
            sales: item._sum.quantity ?? 0,
            image: product.images?.[0] ?? null,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    };
  }

  async getActivityLog(limit?: number | string) {
    const safeLimit = this.normalizeLimit(limit, DEFAULT_LIST_LIMIT);

    const logs = await this.prisma.activityLog.findMany({
      take: safeLimit,
      orderBy: { created_at: 'desc' },
      select: {
        admin_name: true,
        action: true,
        created_at: true,
        type: true,
      },
    });

    return {
      activities: logs.map((log) => ({
        admin: log.admin_name,
        action: log.action,
        time: dayjs(log.created_at).fromNow(),
        type: log.type,
        createdAt: log.created_at.toISOString(),
      })),
    };
  }

  private async getPeriodStats(start: Date, end: Date) {
    const orderWhere = this.getCompletedOrderWhere(start, end);

    const [orderSummary, customers, products] = await Promise.all([
      this.prisma.order.aggregate({
        where: orderWhere,
        _sum: { total_amount: true },
        _count: { id: true },
      }),
      this.prisma.customer.count({
        where: { created_at: { gte: start, lt: end } },
      }),
      this.prisma.product.count({
        where: {
          status: product_status.ACTIVE,
          created_at: { gte: start, lt: end },
        },
      }),
    ]);

    return {
      revenue: Number(orderSummary._sum.total_amount ?? 0),
      orders: orderSummary._count.id,
      customers,
      products,
    };
  }

  private formatStat(
    title: string,
    current: number,
    previous: number,
    suffix: string,
  ) {
    const diff = current - previous;
    const trend = diff >= 0 ? 'up' : 'down';
    const trendLabel = previous === 0 ? 'vs previous period' : 'vs last period';
    const trendValue =
      previous === 0
        ? current > 0
          ? '100%'
          : '0%'
        : `${Math.abs((diff / previous) * 100).toFixed(1)}%`;

    return {
      title,
      value: current,
      trend,
      trendValue,
      trendLabel,
      suffix,
    };
  }

  private normalizePeriod(period?: string): DashboardPeriod {
    if (!period) {
      return 'month';
    }

    if (this.isDashboardPeriod(period)) {
      return period;
    }

    throw new BadRequestError('Invalid dashboard period');
  }

  private normalizePrecision(precision?: string): ChartPrecision {
    if (!precision) {
      return 'day';
    }

    if (this.isChartPrecision(precision)) {
      return precision;
    }

    throw new BadRequestError('Invalid chart precision');
  }

  private normalizeLimit(limit: number | string | undefined, fallback: number) {
    const parsedLimit =
      typeof limit === 'number' ? limit : limit ? Number(limit) : fallback;

    if (!Number.isFinite(parsedLimit) || parsedLimit < 1) {
      throw new BadRequestError('Limit must be a positive number');
    }

    return Math.min(Math.floor(parsedLimit), MAX_LIST_LIMIT);
  }

  private validateDateRange(from: Date, to: Date) {
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new BadRequestError('Invalid from/to date');
    }

    if (from > to) {
      throw new BadRequestError('`from` must be earlier than or equal to `to`');
    }

    return {
      fromDate: from,
      toDate: to,
    };
  }

  private getCompletedOrderWhere(
    start: Date,
    end: Date,
  ): Prisma.OrderWhereInput {
    return {
      created_at: {
        gte: start,
        lt: end,
      },
      status: {
        not: order_status.CANCELLED,
      },
    };
  }

  private getPeriodBoundaries(period: DashboardPeriod, now: Dayjs) {
    let currentStart: Dayjs;
    let previousStart: Dayjs;

    switch (period) {
      case 'day':
        currentStart = now.startOf('day');
        previousStart = currentStart.subtract(1, 'day');
        break;
      case 'week':
        currentStart = now.startOf('week');
        previousStart = currentStart.subtract(1, 'week');
        break;
      case 'year':
        currentStart = now.startOf('year');
        previousStart = currentStart.subtract(1, 'year');
        break;
      case 'month':
      default:
        currentStart = now.startOf('month');
        previousStart = currentStart.subtract(1, 'month');
        break;
    }

    return {
      currentStart,
      previousStart,
    };
  }

  private initializeChartBuckets(
    from: Dayjs,
    to: Dayjs,
    precision: ChartPrecision,
  ) {
    const format = this.getChartDateFormat(precision);
    const unit = this.getChartUnit(precision);
    const buckets: Record<string, GroupedChartPoint> = {};
    let current = from.startOf(unit);
    const end = to.startOf(unit);

    while (current.isBefore(end) || current.isSame(end)) {
      const key = current.format(format);
      buckets[key] = {
        date: key,
        revenue: 0,
        orders: 0,
        customers: 0,
        products: 0,
      };
      current = current.add(1, unit);
    }

    return buckets;
  }

  private formatChartKey(date: Date, precision: ChartPrecision) {
    return dayjs(date).format(this.getChartDateFormat(precision));
  }

  private getChartDateFormat(precision: ChartPrecision) {
    switch (precision) {
      case 'hour':
        return 'YYYY-MM-DD HH:00';
      case 'month':
        return 'YYYY-MM';
      case 'day':
      default:
        return 'YYYY-MM-DD';
    }
  }

  private getChartUnit(precision: ChartPrecision): ManipulateType {
    switch (precision) {
      case 'hour':
        return 'hour';
      case 'month':
        return 'month';
      case 'day':
      default:
        return 'day';
    }
  }

  private isDashboardPeriod(value: string): value is DashboardPeriod {
    return DASHBOARD_PERIODS.some((period) => period === value);
  }

  private isChartPrecision(value: string): value is ChartPrecision {
    return CHART_PRECISIONS.some((precision) => precision === value);
  }
}
