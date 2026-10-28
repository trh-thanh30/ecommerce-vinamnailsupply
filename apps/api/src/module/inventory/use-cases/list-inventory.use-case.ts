import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  activeInventoryWhere,
  InventoryRepository,
} from '../repositories/inventory.repository';

@Injectable()
export class ListInventoryUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  async execute(query: {
    where: Prisma.InventoryWhereInput & { low_stock?: boolean };
    skip?: number;
    take?: number;
    orderBy?:
      | Prisma.InventoryOrderByWithRelationInput
      | Prisma.InventoryOrderByWithRelationInput[];
    search?: string;
  }) {
    const { where, skip, take, orderBy, search } = query;
    const { low_stock, OR: filterSearch, ...prismaWhere } = where;

    let searchConditions: Prisma.InventoryWhereInput = prismaWhere;
    const searchTerm = search?.trim();

    if (searchTerm) {
      searchConditions = {
        ...searchConditions,
        OR: this.buildSearchConditions(searchTerm),
      };
    } else if (filterSearch) {
      searchConditions = {
        ...searchConditions,
        OR: filterSearch,
      };
    }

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

  private buildSearchConditions(
    searchTerm: string,
  ): Prisma.InventoryWhereInput[] {
    const contains = { contains: searchTerm, mode: 'insensitive' as const };

    return [
      { product_name: contains },
      { variant_name: contains },
      {
        product: {
          is: {
            OR: [
              { name: contains },
              { sku: contains },
              { barcode: contains },
              { category_name: contains },
              { brand_name: contains },
            ],
          },
        },
      },
      {
        variant: {
          is: {
            OR: [
              { name: contains },
              { sku: contains },
              { barcode: contains },
              {
                product: {
                  OR: [
                    { name: contains },
                    { sku: contains },
                    { barcode: contains },
                    { category_name: contains },
                    { brand_name: contains },
                  ],
                },
              },
            ],
          },
        },
      },
    ];
  }
}
