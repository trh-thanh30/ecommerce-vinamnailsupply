import { Injectable } from '@nestjs/common';
import {
  coupon_rule_type,
  coupon_type,
  customer_tier,
  discount_target,
  Prisma,
} from '@prisma/client';
import { resolveEffectivePrice } from 'app/common/helpers/price.util';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CartWithItems } from '../repository/cart.repository';

type CartPricingItem = CartWithItems['items'][number] & {
  line_subtotal?: number;
  line_discount_amount?: number;
  line_total?: number;
  applied_discount?: AppliedCartDiscount | null;
};

type CartPricingSummary = {
  subtotal: number;
  discount_amount: number;
  total: number;
};

export type CartWithPricing<T extends { items: CartWithItems['items'] }> = Omit<
  T,
  'items'
> & {
  items: CartPricingItem[];
  summary: CartPricingSummary;
};

type AppliedCartDiscount = {
  coupon_id: string;
  code: string;
  name: string;
  min_quantity: number;
  discount_value: number;
  max_discount: number | null;
  discount_amount: number;
  eligible_quantity: number;
  quantity_tiers: AppliedCartDiscountTier[];
  next_tier: AppliedCartDiscountTier | null;
  allow_coupon_stacking: boolean;
  allow_loyalty_stacking: boolean;
};

type AppliedCartDiscountTier = {
  min_quantity: number;
  discount_value: number;
  max_discount: number | null;
};

type CouponWithTiers = Prisma.CouponGetPayload<{
  include: {
    products: { select: { id: true } };
    quantity_tiers: true;
    usages: { select: { id: true } };
  };
}>;

@Injectable()
export class CartPromotionService {
  constructor(private readonly prisma: PrismaService) {}

  async applyProductQuantityDiscounts<
    T extends { items: CartWithItems['items'] },
  >(
    cart: T,
    customerTier: customer_tier,
    customerId: string,
  ): Promise<CartWithPricing<T>> {
    const baseItems = cart.items.map((item) => ({
      ...item,
      line_subtotal: this.calculateLineSubtotal(item, customerTier),
      line_discount_amount: 0,
      line_total: this.calculateLineSubtotal(item, customerTier),
      applied_discount: null,
    })) satisfies CartPricingItem[];

    if (!baseItems.length) {
      return this.buildCartPricing(cart, baseItems);
    }

    const subtotal = this.roundMoney(
      baseItems.reduce((sum, item) => sum + (item.line_subtotal ?? 0), 0),
    );
    const coupons = await this.findActiveProductQuantityCoupons(
      baseItems.map((item) => item.product_id),
      customerId,
      subtotal,
    );

    if (!coupons.length) {
      return this.buildCartPricing(cart, baseItems);
    }

    const couponByProductId = this.mapCouponByProductId(coupons);
    const groupedItems = new Map<
      string,
      { coupon: CouponWithTiers; items: CartPricingItem[] }
    >();

    for (const item of baseItems) {
      const coupon = couponByProductId.get(item.product_id);
      if (!coupon) continue;

      const groupKey = `${coupon.id}:${item.product_id}`;
      const group = groupedItems.get(groupKey) ?? { coupon, items: [] };
      group.items.push(item);
      groupedItems.set(groupKey, group);
    }

    for (const { coupon, items } of groupedItems.values()) {
      this.applyCouponToItems(coupon, items);
    }

    return this.buildCartPricing(cart, baseItems);
  }

  private async findActiveProductQuantityCoupons(
    productIds: string[],
    customerId: string,
    subtotal: number,
  ) {
    const now = new Date();

    const coupons = await this.prisma.coupon.findMany({
      where: {
        is_active: true,
        type: coupon_type.PERCENTAGE,
        rule_type: coupon_rule_type.QUANTITY_TIER,
        target: discount_target.PRODUCT,
        products: { some: { id: { in: productIds } } },
        quantity_tiers: { some: {} },
        AND: [
          {
            OR: [
              { min_order_value: null },
              { min_order_value: { lte: subtotal } },
            ],
          },
          {
            OR: [{ start_at: null }, { start_at: { lte: now } }],
          },
          {
            OR: [{ end_at: null }, { end_at: { gte: now } }],
          },
        ],
      },
      include: {
        products: { select: { id: true } },
        quantity_tiers: { orderBy: { min_quantity: 'asc' } },
        usages: {
          where: { customer_id: customerId },
          select: { id: true },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return coupons.filter(
      (coupon) =>
        (coupon.usage_limit === null ||
          coupon.usage_count < coupon.usage_limit) &&
        coupon.usages.length < coupon.per_user_limit,
    );
  }

  private mapCouponByProductId(coupons: CouponWithTiers[]) {
    const couponByProductId = new Map<string, CouponWithTiers>();

    for (const coupon of coupons) {
      for (const product of coupon.products) {
        if (!couponByProductId.has(product.id)) {
          couponByProductId.set(product.id, coupon);
        }
      }
    }

    return couponByProductId;
  }

  private applyCouponToItems(
    coupon: CouponWithTiers,
    items: CartPricingItem[],
  ) {
    const eligibleQuantity = items.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );
    const tier = [...coupon.quantity_tiers]
      .sort((a, b) => b.min_quantity - a.min_quantity)
      .find((item) => item.min_quantity === eligibleQuantity);

    if (!tier) {
      return;
    }

    const eligibleSubtotal = items.reduce(
      (sum, item) => sum + (item.line_subtotal ?? 0),
      0,
    );
    let discountAmount = eligibleSubtotal * (Number(tier.discount_value) / 100);

    if (tier.max_discount) {
      discountAmount = Math.min(discountAmount, Number(tier.max_discount));
    }

    discountAmount = Math.min(discountAmount, eligibleSubtotal);
    if (discountAmount <= 0 || eligibleSubtotal <= 0) {
      return;
    }

    let allocatedDiscount = 0;
    const quantityTiers = coupon.quantity_tiers.map((item) => ({
      min_quantity: item.min_quantity,
      discount_value: Number(item.discount_value),
      max_discount: item.max_discount ? Number(item.max_discount) : null,
    }));
    const nextTier =
      quantityTiers.find((item) => item.min_quantity > eligibleQuantity) ??
      null;

    items.forEach((item, index) => {
      const lineSubtotal = item.line_subtotal ?? 0;
      const isLast = index === items.length - 1;
      const lineDiscount = isLast
        ? discountAmount - allocatedDiscount
        : this.roundMoney(discountAmount * (lineSubtotal / eligibleSubtotal));

      allocatedDiscount += lineDiscount;
      item.line_discount_amount = this.roundMoney(lineDiscount);
      item.line_total = this.roundMoney(lineSubtotal - lineDiscount);
      item.applied_discount = {
        coupon_id: coupon.id,
        code: coupon.code,
        name: coupon.name,
        min_quantity: tier.min_quantity,
        discount_value: Number(tier.discount_value),
        max_discount: tier.max_discount ? Number(tier.max_discount) : null,
        discount_amount: item.line_discount_amount,
        eligible_quantity: eligibleQuantity,
        quantity_tiers: quantityTiers,
        next_tier: nextTier,
        allow_coupon_stacking: coupon.allow_coupon_stacking,
        allow_loyalty_stacking: coupon.allow_loyalty_stacking,
      };
    });
  }

  private buildCartPricing<T extends { items: CartWithItems['items'] }>(
    cart: T,
    items: CartPricingItem[],
  ): CartWithPricing<T> {
    const subtotal = this.roundMoney(
      items.reduce((sum, item) => sum + (item.line_subtotal ?? 0), 0),
    );
    const discountAmount = this.roundMoney(
      items.reduce((sum, item) => sum + (item.line_discount_amount ?? 0), 0),
    );

    return {
      ...cart,
      items,
      summary: {
        subtotal,
        discount_amount: discountAmount,
        total: this.roundMoney(subtotal - discountAmount),
      },
    };
  }

  private calculateLineSubtotal(
    item: CartWithItems['items'][number],
    customerTier: customer_tier,
  ) {
    const unitPrice = resolveEffectivePrice({
      variantPrice: item.variant?.price,
      variantWholesalePrice: item.variant?.wholesale_price,
      salePrice: item.product.sale_price,
      basePrice: item.product.base_price,
      wholesalePrice: item.product.wholesale_price,
      customerTier,
    });

    return this.roundMoney(unitPrice * item.quantity);
  }

  private roundMoney(value: number) {
    return Math.ceil(Math.round(value * 1e9) / 1e7) / 100;
  }
}
