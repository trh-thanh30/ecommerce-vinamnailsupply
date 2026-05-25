'use client';

import type { CheckoutPreviewData } from '@/app/views/checkout/hooks/useCheckoutPreview';
import { toast } from '@repo/shared';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type CheckoutLoyaltyData = {
  balance?: number | null;
  is_enabled_for_customer?: boolean | null;
  setting?: {
    is_enabled?: boolean | null;
    min_points_to_redeem?: number | string | null;
    allow_coupon_stacking?: boolean | null;
    redemption_mode?: string | null;
    max_redeem_percent?: number | null;
    point_value?: number | string | null;
  } | null;
} | null;

type UseCheckoutLoyaltyParams = {
  user: unknown;
  loyaltyData: CheckoutLoyaltyData | undefined;
  previewData: CheckoutPreviewData | null;
  appliedCouponDiscount: number;
  hasCouponApplied: boolean;
  hasNonStackableBulkLoyalty: boolean;
  getSelectedSubtotalPrice: () => number;
  getSelectedDiscountAmount: () => number;
};

export function useCheckoutLoyalty({
  user,
  loyaltyData,
  previewData,
  appliedCouponDiscount,
  hasCouponApplied,
  hasNonStackableBulkLoyalty,
  getSelectedSubtotalPrice,
  getSelectedDiscountAmount,
}: UseCheckoutLoyaltyParams) {
  const [loyaltyPointsInput, setLoyaltyPointsInput] = useState('');
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false);
  const prevLoyaltyToastRef = useRef<string>('');
  const loyaltyPoints = Number(loyaltyPointsInput) || 0;
  const canUseLoyalty =
    Boolean(user) &&
    Boolean(loyaltyData?.setting?.is_enabled) &&
    Boolean(loyaltyData?.is_enabled_for_customer) &&
    (loyaltyData?.balance ?? 0) >=
      Number(loyaltyData?.setting?.min_points_to_redeem ?? Number.POSITIVE_INFINITY) &&
    (!hasCouponApplied || Boolean(loyaltyData?.setting?.allow_coupon_stacking)) &&
    !hasNonStackableBulkLoyalty;

  const loyaltyLimit = useMemo(() => {
    if (!loyaltyData?.setting) {
      return {
        maxPointsNeeded: 0,
        maxAllowedPoints: 0,
        isCappedByStoreLimit: false,
        maxDiscount: 0,
        maxPercent: 0,
      };
    }

    const balance = loyaltyData.balance ?? 0;
    const subtotal = previewData ? previewData.subtotal : getSelectedSubtotalPrice();
    const appliedDiscount = previewData
      ? Math.max(
          0,
          previewData.discountAmount - (previewData.loyaltyRedemption?.discount_amount ?? 0),
        )
      : getSelectedDiscountAmount() + appliedCouponDiscount;
    const baseSubtotal = Math.max(0, subtotal - appliedDiscount);
    const shippingFee = previewData ? previewData.shippingFee : 0;
    const redemptionMode = loyaltyData.setting.redemption_mode;

    let baseAmount = baseSubtotal;
    if (redemptionMode === 'ORDER_DISCOUNT') {
      baseAmount = baseSubtotal + shippingFee;
    } else if (redemptionMode === 'PRODUCT_SUBTOTAL') {
      baseAmount = baseSubtotal;
    }

    const maxPercent = loyaltyData.setting.max_redeem_percent ?? 0;
    const maxDiscount = baseAmount * (maxPercent / 100);
    const pointValue = Number(loyaltyData.setting.point_value) || 0.01;
    const maxPointsNeeded = pointValue > 0 ? Math.floor(maxDiscount / pointValue) : 0;
    const maxAllowedPoints = Math.min(balance, maxPointsNeeded);
    const isCappedByStoreLimit = maxPointsNeeded < balance;

    return {
      maxPointsNeeded,
      maxAllowedPoints,
      isCappedByStoreLimit,
      maxDiscount,
      maxPercent,
    };
  }, [
    appliedCouponDiscount,
    getSelectedDiscountAmount,
    getSelectedSubtotalPrice,
    loyaltyData,
    previewData,
  ]);

  const estimateLoyaltyDiscount = useCallback(
    (points: number) => {
      if (!canUseLoyalty || !loyaltyData?.setting || points <= 0) {
        return 0;
      }

      if (points < Number(loyaltyData.setting.min_points_to_redeem ?? 0)) {
        return 0;
      }

      const pointValue = Number(loyaltyData.setting.point_value) || 0.01;
      const estimatedDiscount = points * pointValue;

      return Math.round(Math.min(estimatedDiscount, loyaltyLimit.maxDiscount) * 100) / 100;
    },
    [canUseLoyalty, loyaltyData?.setting, loyaltyLimit.maxDiscount],
  );

  const localLoyaltyDiscount = useMemo(
    () => estimateLoyaltyDiscount(loyaltyPoints),
    [estimateLoyaltyDiscount, loyaltyPoints],
  );

  const handleLoyaltyPointsChange = useCallback(
    (value: string) => {
      if (!value) {
        setLoyaltyPointsInput('');
        return;
      }

      const points = Math.max(0, Math.floor(Number(value) || 0));
      setLoyaltyPointsInput(String(Math.min(points, loyaltyLimit.maxAllowedPoints)));
    },
    [loyaltyLimit.maxAllowedPoints],
  );

  const showLoyaltyAppliedToast = useCallback((points: number, discount: number) => {
    if (points <= 0 || discount <= 0) {
      return;
    }

    prevLoyaltyToastRef.current = `${points}:${discount}`;
    toast.success(`${points.toLocaleString()} loyalty points applied.`, {
      description: `Estimated discount: £${discount.toFixed(2)}.`,
    });
  }, []);

  const handleUseAllLoyaltyPoints = useCallback(() => {
    const points = loyaltyLimit.maxAllowedPoints;
    const discount = estimateLoyaltyDiscount(points);

    setLoyaltyPointsInput(String(points));
    showLoyaltyAppliedToast(points, discount);
  }, [estimateLoyaltyDiscount, loyaltyLimit.maxAllowedPoints, showLoyaltyAppliedToast]);

  const handleClearLoyaltyPoints = useCallback(() => {
    if (!loyaltyPointsInput) {
      return;
    }

    setLoyaltyPointsInput('');
    prevLoyaltyToastRef.current = '';
    toast.success('Loyalty points removed.');
  }, [loyaltyPointsInput]);

  const rejectLoyalty = useCallback((message: string) => {
    toast.error(message);
    setLoyaltyPointsInput('');
  }, []);

  useEffect(() => {
    if (hasNonStackableBulkLoyalty && loyaltyPointsInput) {
      setLoyaltyPointsInput('');
      toast.error(
        'Loyalty points removed because they cannot be combined with this quantity discount.',
      );
    }
  }, [hasNonStackableBulkLoyalty, loyaltyPointsInput]);

  useEffect(() => {
    if (!loyaltyPointsInput || localLoyaltyDiscount <= 0 || loyaltyPoints <= 0) {
      prevLoyaltyToastRef.current = '';
      return;
    }

    const toastKey = `${loyaltyPoints}:${localLoyaltyDiscount}`;
    if (prevLoyaltyToastRef.current === toastKey) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      prevLoyaltyToastRef.current = toastKey;
      toast.success(`${loyaltyPoints.toLocaleString()} loyalty points applied.`, {
        description: `Estimated discount: £${localLoyaltyDiscount.toFixed(2)}.`,
      });
    }, 600);

    return () => window.clearTimeout(timeoutId);
  }, [loyaltyPointsInput, loyaltyPoints, localLoyaltyDiscount]);

  return {
    loyaltyPointsInput,
    isLoyaltyOpen,
    setIsLoyaltyOpen,
    loyaltyPoints,
    canUseLoyalty,
    loyaltyLimit,
    localLoyaltyDiscount,
    handleLoyaltyPointsChange,
    handleUseAllLoyaltyPoints,
    handleClearLoyaltyPoints,
    rejectLoyalty,
  };
}
