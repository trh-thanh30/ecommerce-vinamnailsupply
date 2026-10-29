import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CouponRepository } from '../repositories/coupon.repository';

@Injectable()
export class ApplyCouponUseCase {
  constructor(private readonly couponRepository: CouponRepository) {}

  async execute(
    couponId: string,
    customerId: string,
    orderId: string,
    tx: Prisma.TransactionClient,
  ) {
    const client = this.couponRepository.client(tx);

    await this.couponRepository.incrementUsage(couponId, client);

    return this.couponRepository.createUsage(
      {
        coupon_id: couponId,
        customer_id: customerId,
        order_id: orderId,
      },
      client,
    );
  }
}
