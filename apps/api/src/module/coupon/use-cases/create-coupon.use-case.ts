import { Injectable } from '@nestjs/common';
import { coupon_rule_type, Prisma } from '@prisma/client';
import { CreateCouponDto } from '../dto/coupon.dto';
import { CouponRepository } from '../repositories/coupon.repository';
import {
  buildQuantityTierData,
  validateCouponConfig,
} from './coupon-business-rules';

@Injectable()
export class CreateCouponUseCase {
  constructor(private readonly couponRepository: CouponRepository) {}

  execute(dto: CreateCouponDto) {
    validateCouponConfig(dto);

    const { product_ids, category_ids, quantity_tiers, rule_type, ...data } =
      dto;
    const nextRuleType = rule_type ?? coupon_rule_type.FLAT;

    return this.couponRepository.create({
      ...data,
      rule_type: nextRuleType,
      discount_value: new Prisma.Decimal(dto.discount_value),
      max_discount: dto.max_discount
        ? new Prisma.Decimal(dto.max_discount)
        : null,
      min_order_value: dto.min_order_value
        ? new Prisma.Decimal(dto.min_order_value)
        : null,
      products: product_ids
        ? { connect: product_ids.map((id) => ({ id })) }
        : undefined,
      categories: category_ids
        ? { connect: category_ids.map((id) => ({ id })) }
        : undefined,
      quantity_tiers:
        nextRuleType === coupon_rule_type.QUANTITY_TIER
          ? { create: buildQuantityTierData(quantity_tiers ?? []) }
          : undefined,
    });
  }
}
