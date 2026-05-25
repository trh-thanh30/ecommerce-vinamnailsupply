import { Injectable } from '@nestjs/common';
import { order_refund_status, order_refund_type } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

@Injectable()
export class ListOrderRefundStatsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute() {
    const [total, totalAmount, statusStats, typeStats] = await Promise.all([
      this.prisma.orderRefund.count(),
      this.prisma.orderRefund.aggregate({
        _sum: { refund_amount: true },
      }),
      this.prisma.orderRefund.groupBy({
        by: ['status'],
        _count: { _all: true },
        _sum: { refund_amount: true },
      }),
      this.prisma.orderRefund.groupBy({
        by: ['refund_type'],
        _count: { _all: true },
        _sum: { refund_amount: true },
      }),
    ]);

    const byStatus = Object.fromEntries(
      Object.values(order_refund_status).map((status) => [
        status,
        { count: 0, amount: 0 },
      ]),
    ) as Record<order_refund_status, { count: number; amount: number }>;
    const byType = Object.fromEntries(
      Object.values(order_refund_type).map((type) => [
        type,
        { count: 0, amount: 0 },
      ]),
    ) as Record<order_refund_type, { count: number; amount: number }>;

    statusStats.forEach((stat) => {
      byStatus[stat.status] = {
        count: stat._count._all,
        amount: Number(stat._sum.refund_amount ?? 0),
      };
    });

    typeStats.forEach((stat) => {
      byType[stat.refund_type] = {
        count: stat._count._all,
        amount: Number(stat._sum.refund_amount ?? 0),
      };
    });

    return {
      total,
      total_amount: Number(totalAmount._sum.refund_amount ?? 0),
      pending: byStatus.PENDING.count,
      processing: byStatus.PROCESSING.count,
      manual_review: byStatus.MANUAL_REVIEW.count,
      completed: byStatus.COMPLETED.count,
      failed: byStatus.FAILED.count,
      full: byType.FULL.count,
      partial: byType.PARTIAL.count,
      active: byStatus.PENDING.count + byStatus.PROCESSING.count,
      active_amount: byStatus.PENDING.amount + byStatus.PROCESSING.amount,
      completed_amount: byStatus.COMPLETED.amount,
      failed_amount: byStatus.FAILED.amount,
      by_status: byStatus,
      by_type: byType,
    };
  }
}
