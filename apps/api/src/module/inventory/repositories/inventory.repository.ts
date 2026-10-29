import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

export type DbClient = Prisma.TransactionClient | PrismaService;

export const activeInventoryWhere = {
  OR: [{ product: { is_deleted: false } }, { variant: { is_deleted: false } }],
} satisfies Prisma.InventoryWhereInput;

export const inventoryWithProductInclude = {
  product: {
    include: {
      brand: true,
      category: true,
    },
  },
  variant: {
    include: {
      product: {
        include: {
          brand: true,
          category: true,
        },
      },
    },
  },
} satisfies Prisma.InventoryInclude;

export const inventoryLogWithInventoryInclude = {
  inventory: {
    select: {
      product_name: true,
      variant_name: true,
    },
  },
} satisfies Prisma.InventoryLogInclude;

@Injectable()
export class InventoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  client(tx?: Prisma.TransactionClient): DbClient {
    return tx || this.prisma;
  }

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  create(
    data: Prisma.InventoryUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.inventory.create({ data });
  }

  findById(id: string, client: DbClient = this.prisma) {
    return client.inventory.findUnique({
      where: { id },
      include: inventoryWithProductInclude,
    });
  }

  findByProductId(productId: string, client: DbClient = this.prisma) {
    return client.inventory.findUnique({ where: { product_id: productId } });
  }

  findByVariantId(variantId: string, client: DbClient = this.prisma) {
    return client.inventory.findUnique({ where: { variant_id: variantId } });
  }

  list(params: {
    where: Prisma.InventoryWhereInput;
    skip?: number;
    take?: number;
    orderBy?:
      | Prisma.InventoryOrderByWithRelationInput
      | Prisma.InventoryOrderByWithRelationInput[];
  }) {
    const { where, skip, take, orderBy } = params;

    return Promise.all([
      this.prisma.inventory.findMany({
        where,
        skip,
        take,
        orderBy,
        include: inventoryWithProductInclude,
      }),
      this.prisma.inventory.count({ where }),
    ]);
  }

  findTrackedActive(select?: Prisma.InventorySelect) {
    return this.prisma.inventory.findMany({
      where: {
        is_tracking: true,
        ...activeInventoryWhere,
      },
      select,
    });
  }

  findTrackedActiveOrderedByQuantity() {
    return this.prisma.inventory.findMany({
      where: {
        is_tracking: true,
        ...activeInventoryWhere,
      },
      orderBy: { quantity: 'asc' },
    });
  }

  updateById(
    id: string,
    data: Prisma.InventoryUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.inventory.update({ where: { id }, data });
  }

  updateByProductId(
    productId: string,
    data: Prisma.InventoryUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.inventory.update({
      where: { product_id: productId },
      data,
    });
  }

  updateProductQuantity(
    productId: string,
    data: Prisma.ProductUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.product.update({ where: { id: productId }, data });
  }

  updateVariantQuantity(
    variantId: string,
    data: Prisma.ProductVariantUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.productVariant.update({ where: { id: variantId }, data });
  }

  createLog(
    data: Prisma.InventoryLogUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.inventoryLog.create({ data });
  }

  aggregateQuantity(where: Prisma.InventoryWhereInput) {
    return this.prisma.inventory.aggregate({
      where,
      _sum: { quantity: true },
    });
  }

  count(where: Prisma.InventoryWhereInput) {
    return this.prisma.inventory.count({ where });
  }

  findLogs(inventoryId: string) {
    return this.prisma.inventoryLog.findMany({
      where: { inventory_id: inventoryId },
      orderBy: { created_at: 'desc' },
      include: inventoryLogWithInventoryInclude,
      take: 100,
    });
  }

  findAllLogs(params: {
    where?: Prisma.InventoryLogWhereInput;
    skip?: number;
    take?: number;
  }) {
    const { where, skip, take } = params;
    return Promise.all([
      this.prisma.inventoryLog.findMany({
        where,
        skip,
        take,
        orderBy: { created_at: 'desc' },
        include: inventoryLogWithInventoryInclude,
      }),
      this.prisma.inventoryLog.count({ where }),
    ]);
  }
}
