import { Injectable } from '@nestjs/common';
import { order_status, Prisma, product_status } from '@prisma/client';
import { BadRequestError } from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import dayjs, { Dayjs, ManipulateType } from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { STORE_TIME_ZONE } from '@repo/shared/core';
import type {
  DashboardPeriod,
  ChartPrecision,
  GroupedChartPoint,
} from './dashboard.type';

dayjs.extend(relativeTime);
dayjs.extend(utc);
dayjs.extend(timezone);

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
    const range = this.getPeriodBoundaries(normalizedPeriod);

    const [currentStats, previousStats] = await Promise.all([
      this.getPeriodStats(range.currentStart, range.currentEnd),
      this.getPeriodStats(range.previousStart, range.previousEnd),
    ]);

    return {
      period: normalizedPeriod,
      range: {
        from: range.currentStart.toISOString(),
        to: range.currentEnd.toISOString(),
        previousFrom: range.previousStart.toISOString(),
        previousTo: range.previousEnd.toISOString(),
        timeZone: range.timeZone,
      },
      stats: [
        this.formatStat(
          'Order value',
          currentStats.revenue,
          previousStats.revenue,
          normalizedPeriod,
        ),
        this.formatStat(
          'Total Orders',
          currentStats.orders,
          previousStats.orders,
          normalizedPeriod,
        ),
        this.formatStat(
          'New Customers',
          currentStats.customers,
          previousStats.customers,
          normalizedPeriod,
        ),
        this.formatStat(
          'New Active Products',
          currentStats.products,
          previousStats.products,
          normalizedPeriod,
        ),
      ],
    };
  }

  async getChartData(from: Date, to: Date, precision: ChartPrecision = 'day') {
    const normalizedPrecision = this.normalizePrecision(precision);
    const { fromDate, toDate } = this.validateDateRange(from, to);

    const orderWhere = this.getCompletedOrderWhere(fromDate, toDate);
    const customerWhere = { created_at: { gte: fromDate, lt: toDate } };
    const productWhere = {
      created_at: { gte: fromDate, lt: toDate },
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
      dayjs(fromDate).tz(STORE_TIME_ZONE),
      dayjs(toDate).tz(STORE_TIME_ZONE),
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
    period: DashboardPeriod,
  ) {
    const comparisonLabels: Record<DashboardPeriod, string> = {
      day: 'vs yesterday, same time',
      week: 'vs same period last week',
      month: 'vs same period last month',
      year: 'vs same period last year',
    };

    return {
      title,
      value: current,
      previousValue: previous,
      ...this.getStatChange(current, previous),
      trendLabel: comparisonLabels[period],
      suffix: '',
    };
  }

  private getStatChange(current: number, previous: number) {
    if (current === previous) {
      return { trend: 'flat' as const, trendValue: 'No change' };
    }
    if (previous === 0) {
      return { trend: 'new' as const, trendValue: 'New activity' };
    }
    return {
      trend: current > previous ? ('up' as const) : ('down' as const),
      trendValue: `${Math.abs(((current - previous) / previous) * 100).toFixed(1)}%`,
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

  private getPeriodBoundaries(period: DashboardPeriod) {
    const now = dayjs().tz(STORE_TIME_ZONE);
    const currentStart = now.startOf(period);
    const previousMonth = now.subtract(1, 'month');
    // Build local wall times again so each boundary gets its own DST offset.
    const previousWallTime =
      period === 'month'
        ? previousMonth.date(Math.min(now.date(), previousMonth.daysInMonth()))
        : now.subtract(1, period);
    const previousEnd = dayjs.tz(
      previousWallTime.format('YYYY-MM-DD HH:mm:ss.SSS'),
      STORE_TIME_ZONE,
    );
    const previousStart = dayjs.tz(
      currentStart.subtract(1, period).format('YYYY-MM-DD HH:mm:ss.SSS'),
      STORE_TIME_ZONE,
    );
    return {
      currentStart: currentStart.toDate(),
      currentEnd: now.toDate(),
      previousStart: previousStart.toDate(),
      previousEnd: previousEnd.toDate(),
      timeZone: STORE_TIME_ZONE,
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
    return dayjs(date)
      .tz(STORE_TIME_ZONE)
      .format(this.getChartDateFormat(precision));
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
