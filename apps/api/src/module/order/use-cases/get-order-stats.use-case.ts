import { Injectable } from '@nestjs/common';
import { order_status } from '@prisma/client';
import { OrderRepository } from '../repository/order.repository';
import { emptyOrderStats } from './order-business-rules';

@Injectable()
export class GetOrderStatsUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute() {
    const stats = await this.orderRepository.groupStats();
    const formattedStats = emptyOrderStats();

    stats.forEach((stat) => {
      const count = stat._count.id;
      const amount = Number(stat._sum.total_amount || 0);

      formattedStats.total += count;
      formattedStats.total_revenue += amount;

      switch (stat.status) {
        case order_status.PENDING:
          formattedStats.pending = count;
          break;
        case order_status.CONFIRMED:
          formattedStats.confirmed = count;
          break;
        case order_status.PROCESSING:
          formattedStats.processing = count;
          break;
        case order_status.SHIPPING:
          formattedStats.shipping = count;
          break;
        case order_status.DELIVERED:
          formattedStats.delivered = count;
          break;
        case order_status.CANCELLED:
          formattedStats.cancelled = count;
          break;
        case order_status.REFUNDED:
          formattedStats.refunded = count;
          break;
      }
    });

    return formattedStats;
  }
}
