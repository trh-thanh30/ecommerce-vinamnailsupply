import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { coupon_rule_type, discount_target, Prisma } from '@prisma/client';
import {
  CouponRepository,
  CouponWithRelations,
} from '../repositories/coupon.repository';
import { CouponItemInput } from './coupon-business-rules';

@Injectable()
export class ValidateCouponUseCase {
  constructor(private readonly couponRepository: CouponRepository) {}

  async execute(
    code: string,
    customerId: string,
    subtotal: number,
    items: CouponItemInput[],
    tx?: Prisma.TransactionClient,
  ) {
    const client = this.couponRepository.client(tx);
    const coupon = await this.couponRepository.findByCode(code, client);

    if (!coupon) {
      throw new NotFoundException('Coupon code is invalid');
    }

    if (!coupon.is_active) {
      throw new BadRequestException('Coupon is no longer active');
    }

    if (coupon.rule_type === coupon_rule_type.QUANTITY_TIER) {
      throw new BadRequestException(
        'Quantity discount coupons are applied automatically and cannot be entered as coupon codes',
      );
    }

    const now = new Date();
    if (coupon.start_at && coupon.start_at > now) {
      throw new BadRequestException('Coupon is not yet valid');
    }

    if (coupon.end_at && coupon.end_at < now) {
      throw new BadRequestException('Coupon has expired');
    }

    if (
      coupon.usage_limit !== null &&
      coupon.usage_count >= coupon.usage_limit
    ) {
      throw new BadRequestException('Coupon usage limit reached');
    }

    if (
      coupon.min_order_value &&
      new Prisma.Decimal(subtotal).lessThan(coupon.min_order_value)
    ) {
      throw new BadRequestException(
        `Minimum order value of ${coupon.min_order_value.toString()} required`,
      );
    }

    const customerUsageCount = await this.couponRepository.countCustomerUsage(
      coupon.id,
      customerId,
      client,
    );

    if (customerUsageCount >= coupon.per_user_limit) {
      throw new BadRequestException(
        'You have reached the usage limit for this coupon',
      );
    }

    const applicableScope = this.getApplicableScope(coupon, subtotal, items);
    this.validateQuantityTierScope(coupon, applicableScope.quantity);

    return {
      coupon,
      applicable_subtotal: applicableScope.subtotal,
      applicable_quantity: applicableScope.quantity,
    };
  }

  private getApplicableScope(
    coupon: CouponWithRelations,
    subtotal: number,
    items: CouponItemInput[],
  ) {
    if (
      coupon.rule_type === coupon_rule_type.QUANTITY_TIER &&
      coupon.target === discount_target.PRODUCT
    ) {
      return this.getProductQuantityTierScope(coupon, items);
    }

    let applicableItems = items;

    if (coupon.target === discount_target.PRODUCT) {
      const allowedProductIds = coupon.products.map((product) => product.id);
      applicableItems = items.filter((item) =>
        allowedProductIds.includes(item.product_id),
      );

      if (!applicableItems.length) {
        throw new BadRequestException(
          'This coupon is not applicable to any products in your cart',
        );
      }
    }

    if (coupon.target === discount_target.CATEGORY) {
      const allowedCategoryIds = coupon.categories.map(
        (category) => category.id,
      );
      applicableItems = items.filter((item) =>
        allowedCategoryIds.includes(item.category_id),
      );

      if (!applicableItems.length) {
        throw new BadRequestException(
          'This coupon is not applicable to any categories in your cart',
        );
      }
    }

    return {
      subtotal:
        coupon.target === discount_target.ALL
          ? subtotal
          : applicableItems.reduce((sum, item) => sum + item.total_price, 0),
      quantity: applicableItems.reduce(
        (sum, item) => sum + (item.quantity ?? 1),
        0,
      ),
    };
  }

  private validateQuantityTierScope(
    coupon: CouponWithRelations,
    applicableQuantity: number,
  ) {
    if (coupon.rule_type !== coupon_rule_type.QUANTITY_TIER) {
      return;
    }

    const hasExactTier = coupon.quantity_tiers.some(
      (tier) => tier.min_quantity === applicableQuantity,
    );

    if (!hasExactTier) {
      throw new BadRequestException(
        'Coupon requires an exact eligible product quantity',
      );
    }
  }

  private getProductQuantityTierScope(
    coupon: CouponWithRelations,
    items: CouponItemInput[],
  ) {
    const allowedProductIds = new Set(
      coupon.products.map((product) => product.id),
    );
    const tierByQuantity = new Map(
      coupon.quantity_tiers.map((tier) => [tier.min_quantity, tier]),
    );
    const productGroups = new Map<
      string,
      { subtotal: number; quantity: number }
    >();

    for (const item of items) {
      if (!allowedProductIds.has(item.product_id)) {
        continue;
      }

      const current = productGroups.get(item.product_id) ?? {
        subtotal: 0,
        quantity: 0,
      };

      current.subtotal += item.total_price;
      current.quantity += item.quantity ?? 1;
      productGroups.set(item.product_id, current);
    }

    if (!productGroups.size) {
      throw new BadRequestException(
        'This coupon is not applicable to any products in your cart',
      );
    }

    const matchingGroups = [...productGroups.values()].filter((group) =>
      tierByQuantity.has(group.quantity),
    );

    if (!matchingGroups.length) {
      throw new BadRequestException(
        'Coupon requires an exact eligible product quantity',
      );
    }

    const highestQuantity = Math.max(
      ...matchingGroups.map((group) => group.quantity),
    );

    return {
      subtotal: matchingGroups
        .filter((group) => group.quantity === highestQuantity)
        .reduce((sum, group) => sum + group.subtotal, 0),
      quantity: highestQuantity,
    };
  }
}
