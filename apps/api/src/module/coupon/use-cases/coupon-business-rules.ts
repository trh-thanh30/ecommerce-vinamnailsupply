import { BadRequestException } from '@nestjs/common';
import {
  coupon_rule_type,
  coupon_type,
  discount_target,
  Prisma,
} from '@prisma/client';
import {
  CouponQuantityTierDto,
  CreateCouponDto,
  UpdateCouponDto,
} from '../dto/coupon.dto';
import { CouponWithRelations } from '../repositories/coupon.repository';

export type CouponItemInput = {
  product_id: string;
  category_id: string;
  total_price: number;
  quantity?: number;
};

export function validateCouponConfig(
  dto: CreateCouponDto | UpdateCouponDto,
  current?: CouponWithRelations,
) {
  const ruleType = dto.rule_type ?? current?.rule_type ?? coupon_rule_type.FLAT;
  const type = dto.type ?? current?.type;
  const target = dto.target ?? current?.target ?? discount_target.ALL;
  const productIds =
    dto.product_ids ?? current?.products.map((product) => product.id) ?? [];
  const tiers =
    dto.quantity_tiers ??
    current?.quantity_tiers.map((tier) => ({
      min_quantity: tier.min_quantity,
      discount_value: Number(tier.discount_value),
      max_discount: tier.max_discount ? Number(tier.max_discount) : null,
    })) ??
    [];

  if (ruleType !== coupon_rule_type.QUANTITY_TIER) {
    return;
  }

  if (type !== coupon_type.PERCENTAGE) {
    throw new BadRequestException(
      'Quantity tier coupons support percentage discounts only',
    );
  }

  if (target !== discount_target.PRODUCT) {
    throw new BadRequestException(
      'Quantity tier coupons must target specific products',
    );
  }

  if (productIds.length === 0) {
    throw new BadRequestException(
      'Quantity tier coupons require at least one target product',
    );
  }

  if (tiers.length === 0) {
    throw new BadRequestException(
      'Quantity tier coupons require at least one tier',
    );
  }

  const minQuantities = new Set<number>();
  for (const tier of tiers) {
    if (minQuantities.has(tier.min_quantity)) {
      throw new BadRequestException(
        'Quantity tier min_quantity values must be unique',
      );
    }

    minQuantities.add(tier.min_quantity);
  }
}

export function buildQuantityTierData(tiers: CouponQuantityTierDto[]) {
  return [...tiers]
    .sort((a, b) => a.min_quantity - b.min_quantity)
    .map((tier) => ({
      min_quantity: tier.min_quantity,
      discount_value: new Prisma.Decimal(tier.discount_value),
      max_discount:
        tier.max_discount !== undefined && tier.max_discount !== null
          ? new Prisma.Decimal(tier.max_discount)
          : null,
    }));
}

export function calculateCouponDiscount(
  coupon: CouponWithRelations,
  subtotal: number,
  shippingFee: number,
  applicableQuantity: number,
) {
  let discount = 0;
  const subtotalDec = new Prisma.Decimal(subtotal);
  let discountValueDec = new Prisma.Decimal(coupon.discount_value);

  if (coupon.rule_type === coupon_rule_type.QUANTITY_TIER) {
    if (coupon.type !== coupon_type.PERCENTAGE) {
      throw new BadRequestException(
        'Quantity tier coupons support percentage discounts only',
      );
    }

    const tier = [...coupon.quantity_tiers]
      .sort((a, b) => b.min_quantity - a.min_quantity)
      .find((item) => item.min_quantity === applicableQuantity);

    if (!tier) {
      throw new BadRequestException(
        'Coupon requires an exact eligible product quantity',
      );
    }

    discountValueDec = new Prisma.Decimal(tier.discount_value);
    discount = subtotalDec.mul(discountValueDec).div(100).toNumber();

    if (tier.max_discount) {
      const maxDiscount = new Prisma.Decimal(tier.max_discount).toNumber();
      discount = Math.min(discount, maxDiscount);
    }

    return Math.min(discount, subtotal + shippingFee);
  }

  switch (coupon.type) {
    case coupon_type.PERCENTAGE:
      discount = subtotalDec.mul(discountValueDec).div(100).toNumber();

      if (coupon.max_discount) {
        const maxDiscount = new Prisma.Decimal(coupon.max_discount).toNumber();
        discount = Math.min(discount, maxDiscount);
      }
      break;

    case coupon_type.FIXED:
      discount = discountValueDec.toNumber();
      break;

    case coupon_type.FREE_SHIP:
      discount = shippingFee;
      break;

    default:
      discount = 0;
  }

  return Math.min(discount, subtotal + shippingFee);
}
