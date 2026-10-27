import { Injectable } from '@nestjs/common';
import { coupon_rule_type, Prisma } from '@prisma/client';
import { UpdateCouponDto } from '../dto/coupon.dto';
import { CouponRepository } from '../repositories/coupon.repository';
import {
  buildQuantityTierData,
  validateCouponConfig,
} from './coupon-business-rules';
import { GetCouponUseCase } from './get-coupon.use-case';

@Injectable()
export class UpdateCouponUseCase {
  constructor(
    private readonly couponRepository: CouponRepository,
    private readonly getCouponUseCase: GetCouponUseCase,
  ) {}

  async execute(id: string, dto: UpdateCouponDto) {
    const current = await this.getCouponUseCase.execute(id);
    validateCouponConfig(dto, current);

    const { product_ids, category_ids, quantity_tiers, rule_type, ...data } =
      dto;
    const nextRuleType = rule_type ?? current.rule_type;
    const shouldReplaceTiers = quantity_tiers !== undefined;
    const shouldClearTiers = nextRuleType === coupon_rule_type.FLAT;

    return this.couponRepository.update(id, {
      ...data,
      rule_type,
      discount_value:
        dto.discount_value !== undefined
          ? new Prisma.Decimal(dto.discount_value)
          : undefined,
      max_discount:
        dto.max_discount !== undefined
          ? dto.max_discount
            ? new Prisma.Decimal(dto.max_discount)
            : null
          : undefined,
      min_order_value:
        dto.min_order_value !== undefined
          ? dto.min_order_value
            ? new Prisma.Decimal(dto.min_order_value)
            : null
          : undefined,
      products: product_ids
        ? { set: product_ids.map((productId) => ({ id: productId })) }
        : undefined,
      categories: category_ids
        ? { set: category_ids.map((categoryId) => ({ id: categoryId })) }
        : undefined,
      quantity_tiers:
        shouldReplaceTiers || shouldClearTiers
          ? {
              deleteMany: {},
              ...(nextRuleType === coupon_rule_type.QUANTITY_TIER
                ? { create: buildQuantityTierData(quantity_tiers ?? []) }
                : {}),
            }
          : undefined,
    });
  }
}
