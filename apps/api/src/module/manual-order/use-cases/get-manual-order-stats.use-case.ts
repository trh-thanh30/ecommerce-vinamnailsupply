import { Injectable } from '@nestjs/common';
import { manual_order_status } from '@prisma/client';
import type { ManualOrderStats } from '@repo/shared';
import { ManualOrderRepository } from '../repository/manual-order.repository';

function emptyManualOrderStats(): ManualOrderStats {
  return {
    total: 0,
    total_amount: 0,
    draft: 0,
    draft_amount: 0,
    submitted: 0,
    submitted_amount: 0,
    void: 0,
    void_amount: 0,
  };
}

@Injectable()
export class GetManualOrderStatsUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(): Promise<ManualOrderStats> {
    const stats = await this.manualOrderRepository.groupStats();
    const formattedStats = emptyManualOrderStats();

    stats.forEach((stat) => {
      const count = stat._count.id;
      const amount = Number(stat._sum.total_amount || 0);

      formattedStats.total += count;
      formattedStats.total_amount += amount;

      switch (stat.status) {
        case manual_order_status.DRAFT:
          formattedStats.draft = count;
          formattedStats.draft_amount = amount;
          break;
        case manual_order_status.SUBMITTED:
          formattedStats.submitted = count;
          formattedStats.submitted_amount = amount;
          break;
        case manual_order_status.VOID:
          formattedStats.void = count;
          formattedStats.void_amount = amount;
          break;
      }
    });

    return formattedStats;
  }
}
