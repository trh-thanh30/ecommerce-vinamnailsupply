import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  activeInventoryWhere,
  InventoryRepository,
} from '../repository/inventory.repository';

@Injectable()
export class ListInventoryUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(query: {
    where: Prisma.InventoryWhereInput & { low_stock?: boolean };
    skip?: number;
    take?: number;
    orderBy?: Prisma.InventoryOrderByWithRelationInput;
  }) {
    const { where, skip, take, orderBy } = query;
    const { low_stock, ...prismaWhere } = where;

    let searchConditions: Prisma.InventoryWhereInput = prismaWhere;

    if (low_stock) {
      const allTracked = await this.inventoryRepository.findTrackedActive({
        id: true,
        quantity: true,
        min_quantity: true,
      });
      const lowStockIds = allTracked
        .filter((inventory) => inventory.quantity <= inventory.min_quantity)
        .map((inventory) => inventory.id);

      searchConditions = {
        ...searchConditions,
        id: { in: lowStockIds },
      };
    }

    const finalWhere: Prisma.InventoryWhereInput = {
      AND: [searchConditions, activeInventoryWhere],
    };

    const [data, total] = await this.inventoryRepository.list({
      where: finalWhere,
      skip,
      take,
      orderBy,
    });

    return { data, total };
  }
}
