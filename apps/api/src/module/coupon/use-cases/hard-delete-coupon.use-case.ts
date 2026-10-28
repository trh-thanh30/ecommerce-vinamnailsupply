import { Injectable } from '@nestjs/common';
import { CouponRepository } from '../repositories/coupon.repository';
import { GetCouponUseCase } from './get-coupon.use-case';

@Injectable()
export class HardDeleteCouponUseCase {
  constructor(
    private readonly couponRepository: CouponRepository,
    private readonly getCouponUseCase: GetCouponUseCase,
  ) {}

  async execute(id: string) {
    await this.getCouponUseCase.execute(id);
    return this.couponRepository.transaction((tx) =>
      this.couponRepository.hardDelete(id, tx),
    );
  }
}
