import { Injectable } from '@nestjs/common';
import { Prisma, inventory_action } from '@prisma/client';
import { InventoryRepository } from '../repositories/inventory.repository';

export type ListInventoryLogsQuery = {
  action?: inventory_action;
  search?: string;
  skip?: number;
  take?: number;
};

@Injectable()
export class GetInventoryLogsUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  execute(inventoryId: string) {
    return this.inventoryRepository.findLogs(inventoryId);
  }

  async listAll(query: ListInventoryLogsQuery) {
    const where = this.buildListWhere(query);
    const [data, total] = await this.inventoryRepository.findAllLogs({
      where,
      skip: query.skip,
      take: query.take,
    });

    return { data, total };
  }

  private buildListWhere(query: ListInventoryLogsQuery) {
    const where: Prisma.InventoryLogWhereInput = {};

    if (query.action) {
      where.action = query.action;
    }

    if (query.search) {
      where.inventory = {
        OR: [
          { product_name: { contains: query.search, mode: 'insensitive' } },
          { variant_name: { contains: query.search, mode: 'insensitive' } },
        ],
      };
    }

    return where;
  }
}
