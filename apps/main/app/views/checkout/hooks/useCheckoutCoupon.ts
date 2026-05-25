'use client';

import { couponApi } from '@/app/api/coupon.api';
import type { CartItem } from '@/app/hooks/useCart';
import { toast } from '@repo/shared';
import { useCallback, useEffect, useState } from 'react';

type BulkDiscount = NonNullable<CartItem['applied_discount']>;

type CouponValidationData = {
  coupon?: {
    type?: string;
    rule_type?: string;
    discount_value?: number | string;
    max_discount?: number | string | null;
    quantity_tiers?: Array<{
      min_quantity: number;
      discount_value: number | string;
      max_discount?: number | string | null;
    }>;
  };
  applicable_subtotal?: number | string;
  applicable_quantity?: number;
};

type UseCheckoutCouponParams = {
  items: CartItem[];
  selectedItemIds: string[] | null | undefined;
  selectedBulkDiscounts: BulkDiscount[];
  hasNonStackableBulkCoupon: boolean;
  getSelectedSubtotalPrice: () => number;
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  const err = error as {
    response?: { data?: { error?: { message?: string }; message?: string } };
    message?: string;
  };

  return (
    err.response?.data?.error?.message || err.response?.data?.message || err.message || fallback
  );
};

const calculateValidatedCouponDiscount = (
  validationData: CouponValidationData,
  fallbackSubtotal: number,
) => {
  const coupon = validationData.coupon;
  if (!coupon) return 0;

  const applicableSubtotal = Number(validationData.applicable_subtotal ?? fallbackSubtotal);
  let discountValue = Number(coupon.discount_value ?? 0);
  let maxDiscount = coupon.max_discount != null ? Number(coupon.max_discount) : null;

  if (coupon.rule_type === 'QUANTITY_TIER') {
    const tier = [...(coupon.quantity_tiers ?? [])]
      .sort((a, b) => b.min_quantity - a.min_quantity)
      .find((item) => item.min_quantity === (validationData.applicable_quantity ?? 0));

    if (tier) {
      discountValue = Number(tier.discount_value);
      maxDiscount = tier.max_discount != null ? Number(tier.max_discount) : null;
    }
  }

  let discount = 0;
  if (coupon.type === 'PERCENTAGE') {
    discount = applicableSubtotal * (discountValue / 100);
    if (maxDiscount != null) {
      discount = Math.min(discount, maxDiscount);
    }
  } else if (coupon.type === 'FIXED') {
    discount = discountValue;
  }

  return Math.round(Math.min(discount, applicableSubtotal) * 100) / 100;
};

export function useCheckoutCoupon({
  items,
  selectedItemIds,
  selectedBulkDiscounts,
  hasNonStackableBulkCoupon,
  getSelectedSubtotalPrice,
}: UseCheckoutCouponParams) {
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');
  const [appliedCouponDiscount, setAppliedCouponDiscount] = useState(0);
  const [isCouponApplying, setIsCouponApplying] = useState(false);

  const clearCoupon = useCallback(() => {
    setAppliedCoupon('');
    setAppliedCouponDiscount(0);
  }, []);

  const rejectCoupon = useCallback(
    (message: string) => {
      toast.error(message);
      clearCoupon();
    },
    [clearCoupon],
  );

  const handleApplyCoupon = useCallback(
    async (code: string) => {
      const nextCode = code.trim();

      if (!nextCode) {
        toast.error('Enter a coupon code.');
        return;
      }

      if (appliedCoupon && appliedCoupon.toLowerCase() === nextCode.toLowerCase()) {
        toast.success(`Coupon "${nextCode}" is already applied.`);
        return;
      }

      if (hasNonStackableBulkCoupon) {
        toast.error('Coupon codes cannot be combined with the selected quantity discount.');
        return;
      }

      const selectedIds = selectedItemIds ?? items.map((item) => item.id);
      const selectedItems = items.filter((item) => selectedIds.includes(item.id));
      const duplicateBulkDiscount = selectedBulkDiscounts.find(
        (discount) => discount.code.toLowerCase() === nextCode.toLowerCase(),
      );

      if (duplicateBulkDiscount) {
        toast.error(`Coupon "${nextCode}" is already applied as a quantity discount.`);
        return;
      }

      if (!selectedItems.length) {
        toast.error('Select at least one item before applying a coupon.');
        return;
      }

      setIsCouponApplying(true);

      try {
        const subtotal = getSelectedSubtotalPrice();
        const response = await couponApi.validate({
          code: nextCode,
          subtotal,
          items: selectedItems.map((item) => ({
            product_id: item.product_id,
            category_id: item.category_id ?? '',
            quantity: item.quantity,
            total_price: item.line_subtotal,
          })),
        });
        const validationData = response.data.data ?? response.data;

        setAppliedCoupon(nextCode);
        setAppliedCouponDiscount(calculateValidatedCouponDiscount(validationData, subtotal));
        toast.success(`Coupon "${nextCode}" applied!`);
      } catch (error: unknown) {
        toast.error(getApiErrorMessage(error, 'Could not apply coupon.'));
        clearCoupon();
      } finally {
        setIsCouponApplying(false);
      }
    },
    [
      appliedCoupon,
      clearCoupon,
      getSelectedSubtotalPrice,
      hasNonStackableBulkCoupon,
      items,
      selectedBulkDiscounts,
      selectedItemIds,
    ],
  );

  useEffect(() => {
    if (hasNonStackableBulkCoupon && appliedCoupon) {
      clearCoupon();
      toast.error('Coupon removed because it cannot be combined with this quantity discount.');
    }
  }, [appliedCoupon, clearCoupon, hasNonStackableBulkCoupon]);

  return {
    appliedCoupon,
    appliedCouponDiscount,
    isCouponApplying,
    handleApplyCoupon,
    rejectCoupon,
  };
}
