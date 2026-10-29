import { Module } from '@nestjs/common';
import { CouponService } from './coupon.service';
import { CouponController } from './coupon.controller';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CouponRepository } from './repositories/coupon.repository';
import { ApplyCouponUseCase } from './use-cases/apply-coupon.use-case';
import { CreateCouponUseCase } from './use-cases/create-coupon.use-case';
import { DeactivateCouponUseCase } from './use-cases/deactivate-coupon.use-case';
import { GetCouponUseCase } from './use-cases/get-coupon.use-case';
import { HardDeleteCouponUseCase } from './use-cases/hard-delete-coupon.use-case';
import { ListCouponsUseCase } from './use-cases/list-coupons.use-case';
import { UpdateCouponUseCase } from './use-cases/update-coupon.use-case';
import { ValidateAndCalcCouponUseCase } from './use-cases/validate-and-calc-coupon.use-case';
import { ValidateCouponUseCase } from './use-cases/validate-coupon.use-case';

@Module({
  controllers: [CouponController],
  providers: [
    CouponService,
    CouponRepository,
    PrismaService,
    ApplyCouponUseCase,
    CreateCouponUseCase,
    DeactivateCouponUseCase,
    GetCouponUseCase,
    HardDeleteCouponUseCase,
    ListCouponsUseCase,
    UpdateCouponUseCase,
    ValidateAndCalcCouponUseCase,
    ValidateCouponUseCase,
  ],
  exports: [CouponService],
})
export class CouponModule {}
