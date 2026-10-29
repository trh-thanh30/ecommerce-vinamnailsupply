import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CouponRepository } from '../repositories/coupon.repository';

@Injectable()
export class GetCouponUseCase {
  constructor(private readonly couponRepository: CouponRepository) {}

  async execute(id: string, tx?: Prisma.TransactionClient) {
    const coupon = await this.couponRepository.findById(
      id,
      this.couponRepository.client(tx),
    );

    if (!coupon) {
      throw new NotFoundException('Coupon not found');
    }

    return coupon;
  }
}
