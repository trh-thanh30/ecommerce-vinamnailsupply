import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class ProductVariantRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findProductById(productId: string, client: DbClient = this.prisma) {
    return client.product.findUnique({
      where: { id: productId },
      include: { inventory: true },
    });
  }

  findNameInProduct(
    productId: string,
    name?: string,
    excludeId?: string,
    client: DbClient = this.prisma,
  ) {
    if (!name) return null;
    return client.productVariant.findFirst({
      where: {
        product_id: productId,
        name,
        is_deleted: false,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  findVariantSku(
    sku: string,
    excludeId?: string,
    client: DbClient = this.prisma,
  ) {
    return client.productVariant.findFirst({
      where: {
        sku,
        is_deleted: false,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  findProductSku(sku: string, client: DbClient = this.prisma) {
    return client.product.findFirst({
      where: { sku, is_deleted: false },
    });
  }

  create(
    data: Prisma.ProductVariantUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.productVariant.create({ data });
  }

  findOne(id: string) {
    return this.prisma.productVariant.findUnique({
      where: { id },
      include: {
        product: true,
        inventory: true,
      },
    });
  }

  listByProduct(
    productId: string,
    prismaQuery: {
      where: Prisma.ProductVariantWhereInput;
      skip: number;
      take: number;
      orderBy: Prisma.ProductVariantOrderByWithRelationInput[];
    },
  ) {
    const { where, skip, take, orderBy } = prismaQuery;
    const finalWhere: Prisma.ProductVariantWhereInput = {
      ...where,
      product_id: productId,
      is_deleted: false,
    };

    return Promise.all([
      this.prisma.productVariant.findMany({
        where: finalWhere,
        skip,
        take,
        orderBy,
        include: { inventory: true },
      }),
      this.prisma.productVariant.count({ where: finalWhere }),
    ]);
  }

  update(id: string, data: Prisma.ProductVariantUpdateInput) {
    return this.prisma.productVariant.update({
      where: { id },
      data,
      include: { inventory: true },
    });
  }

  async hardDelete(id: string, client: DbClient = this.prisma) {
    await client.cartItem.updateMany({
      where: { variant_id: id },
      data: { variant_id: null },
    });
    await client.orderItem.updateMany({
      where: { variant_id: id },
      data: { variant_id: null },
    });
    await client.productVariant.delete({ where: { id } });
  }

  countOrderItems(variantId: string) {
    return this.prisma.orderItem.count({
      where: { variant_id: variantId },
    });
  }
}
