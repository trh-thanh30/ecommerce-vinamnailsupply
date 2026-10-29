import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CouponRepository } from '../repositories/coupon.repository';

@Injectable()
export class ListCouponsUseCase {
  constructor(private readonly couponRepository: CouponRepository) {}

  async execute(query: {
    where: Record<string, unknown>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>;
  }) {
    const { where, skip, take, orderBy } = query;
    const finalWhere = {
      ...where,
      is_active: true,
    } satisfies Prisma.CouponWhereInput;

    const [data, total] = await Promise.all([
      this.couponRepository.findMany({
        where: finalWhere,
        skip,
        take,
        orderBy,
      }),
      this.couponRepository.count(finalWhere),
    ]);

    return {
      data,
      pagination: {
        total,
        page: skip ? Math.floor(skip / (take || 10)) + 1 : 1,
        limit: take || 10,
        totalPages: take ? Math.ceil(total / take) : 1,
      },
    };
  }
}
