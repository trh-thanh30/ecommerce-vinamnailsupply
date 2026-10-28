import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

export type DbClient = Prisma.TransactionClient | PrismaService;

export const couponInclude = {
  products: true,
  categories: true,
  quantity_tiers: { orderBy: { min_quantity: 'asc' } },
} satisfies Prisma.CouponInclude;

export type CouponWithRelations = Prisma.CouponGetPayload<{
  include: typeof couponInclude;
}>;

@Injectable()
export class CouponRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  client(tx?: Prisma.TransactionClient): DbClient {
    return tx || this.prisma;
  }

  create(data: Prisma.CouponCreateInput, client: DbClient = this.prisma) {
    return client.coupon.create({
      data,
      include: couponInclude,
    });
  }

  findMany(params: {
    where: Prisma.CouponWhereInput;
    skip: number;
    take: number;
    orderBy: Prisma.CouponOrderByWithRelationInput;
    client?: DbClient;
  }) {
    const { where, skip, take, orderBy, client = this.prisma } = params;

    return client.coupon.findMany({
      where,
      skip,
      take,
      orderBy,
      include: couponInclude,
    });
  }

  count(where: Prisma.CouponWhereInput, client: DbClient = this.prisma) {
    return client.coupon.count({ where });
  }

  findById(id: string, client: DbClient = this.prisma) {
    return client.coupon.findUnique({
      where: { id },
      include: couponInclude,
    });
  }

  findByCode(code: string, client: DbClient = this.prisma) {
    return client.coupon.findUnique({
      where: { code },
      include: couponInclude,
    });
  }

  update(
    id: string,
    data: Prisma.CouponUpdateInput,
    client: DbClient = this.prisma,
  ) {
    return client.coupon.update({
      where: { id },
      data,
      include: couponInclude,
    });
  }

  async hardDelete(id: string, client: DbClient = this.prisma) {
    await client.order.updateMany({
      where: { coupon_id: id },
      data: { coupon_id: null },
    });
    return client.coupon.delete({ where: { id } });
  }

  countCustomerUsage(
    couponId: string,
    customerId: string,
    client: DbClient = this.prisma,
  ) {
    return client.couponUsage.count({
      where: {
        coupon_id: couponId,
        customer_id: customerId,
      },
    });
  }

  incrementUsage(couponId: string, client: DbClient) {
    return client.coupon.update({
      where: { id: couponId },
      data: { usage_count: { increment: 1 } },
    });
  }

  createUsage(data: Prisma.CouponUsageUncheckedCreateInput, client: DbClient) {
    return client.couponUsage.create({ data });
  }
}
