import { Injectable } from '@nestjs/common';
import { coupon_type, Prisma } from '@prisma/client';
import {
  calculateCouponDiscount,
  CouponItemInput,
} from './coupon-business-rules';
import { ValidateCouponUseCase } from './validate-coupon.use-case';

@Injectable()
export class ValidateAndCalcCouponUseCase {
  constructor(private readonly validateCouponUseCase: ValidateCouponUseCase) {}

  async execute(
    code: string,
    customerId: string,
    subtotal: number,
    shippingFee: number,
    items: CouponItemInput[],
    tx?: Prisma.TransactionClient,
  ) {
    const { coupon, applicable_subtotal, applicable_quantity } =
      await this.validateCouponUseCase.execute(
        code,
        customerId,
        subtotal,
        items,
        tx,
      );

    const discountAmount = calculateCouponDiscount(
      coupon,
      applicable_subtotal,
      shippingFee,
      applicable_quantity,
    );

    return {
      coupon,
      discountAmount,
      finalShippingFee: coupon.type === coupon_type.FREE_SHIP ? 0 : shippingFee,
      applicableSubtotal: applicable_subtotal,
    };
  }
}
