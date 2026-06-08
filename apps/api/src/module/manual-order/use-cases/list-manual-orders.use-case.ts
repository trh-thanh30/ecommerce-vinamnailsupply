import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { serializeManualOrder } from '../manual-order.mapper';
import type { ManualOrderListQuery } from '../manual-order.types';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class ListManualOrdersUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(query: ManualOrderListQuery) {
    const [data, total] = await this.manualOrderRepository.list({
      where: query.where as Prisma.ManualOrderWhereInput,
      skip: query.skip,
      take: query.take,
      orderBy: query.orderBy as Prisma.ManualOrderOrderByWithRelationInput[],
    });

    return {
      data: data.map((order) => serializeManualOrder(order)),
      pagination: {
        total,
        page: Math.floor(query.skip / query.take) + 1,
        limit: query.take,
        totalPages: Math.ceil(total / query.take),
      },
    };
  }
}
