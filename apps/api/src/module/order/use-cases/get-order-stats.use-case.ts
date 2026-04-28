import { Injectable } from '@nestjs/common';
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
