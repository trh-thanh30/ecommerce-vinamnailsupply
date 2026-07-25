import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';
import {
  calculateCouponDiscount,
  CouponItemInput,
} from './use-cases/coupon-business-rules';
import { ApplyCouponUseCase } from './use-cases/apply-coupon.use-case';
import { CreateCouponUseCase } from './use-cases/create-coupon.use-case';
import { DeactivateCouponUseCase } from './use-cases/deactivate-coupon.use-case';
import { GetCouponUseCase } from './use-cases/get-coupon.use-case';
import { HardDeleteCouponUseCase } from './use-cases/hard-delete-coupon.use-case';
import { ListCouponsUseCase } from './use-cases/list-coupons.use-case';
import { UpdateCouponUseCase } from './use-cases/update-coupon.use-case';
import { ValidateAndCalcCouponUseCase } from './use-cases/validate-and-calc-coupon.use-case';
import { ValidateCouponUseCase } from './use-cases/validate-coupon.use-case';

@Injectable()
export class CouponService {
  constructor(
    private readonly createCouponUseCase: CreateCouponUseCase,
    private readonly listCouponsUseCase: ListCouponsUseCase,
    private readonly getCouponUseCase: GetCouponUseCase,
    private readonly hardDeleteCouponUseCase: HardDeleteCouponUseCase,
    private readonly updateCouponUseCase: UpdateCouponUseCase,
    private readonly deactivateCouponUseCase: DeactivateCouponUseCase,
    private readonly validateCouponUseCase: ValidateCouponUseCase,
    private readonly validateAndCalcCouponUseCase: ValidateAndCalcCouponUseCase,
    private readonly applyCouponUseCase: ApplyCouponUseCase,
  ) {}

  create(dto: CreateCouponDto) {
    return this.createCouponUseCase.execute(dto);
  }

  findAll(query: {
    where: Record<string, unknown>;
    skip: number;
    take: number;
    orderBy: Record<string, 'asc' | 'desc'>;
  }) {
    return this.listCouponsUseCase.execute(query);
  }

  findOne(id: string) {
    return this.getCouponUseCase.execute(id);
  }

  update(id: string, dto: UpdateCouponDto) {
    return this.updateCouponUseCase.execute(id, dto);
  }

  deactivate(id: string) {
    return this.deactivateCouponUseCase.execute(id);
  }

  hardRemove(id: string) {
    return this.hardDeleteCouponUseCase.execute(id);
  }

  validateCoupon(
    code: string,
    customerId: string,
    subtotal: number,
    items: CouponItemInput[],
    tx?: Prisma.TransactionClient,
  ) {
    return this.validateCouponUseCase.execute(
      code,
      customerId,
      subtotal,
      items,
      tx,
    );
  }

  applyCoupon(
    couponId: string,
    customerId: string,
    orderId: string,
    tx: Prisma.TransactionClient,
  ) {
    return this.applyCouponUseCase.execute(couponId, customerId, orderId, tx);
  }

  calculateDiscount(
    coupon: Parameters<typeof calculateCouponDiscount>[0],
    subtotal: number,
    shippingFee: number,
    applicableQuantity: number,
  ) {
    return calculateCouponDiscount(
      coupon,
      subtotal,
      shippingFee,
      applicableQuantity,
    );
  }

  validateAndCalc(
    code: string,
    customerId: string,
    subtotal: number,
    shippingFee: number,
    items: CouponItemInput[],
    tx?: Prisma.TransactionClient,
  ) {
    return this.validateAndCalcCouponUseCase.execute(
      code,
      customerId,
      subtotal,
      shippingFee,
      items,
      tx,
    );
  }
}
