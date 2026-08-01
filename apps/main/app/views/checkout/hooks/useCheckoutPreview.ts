'use client';

import { paymentApi, type CheckoutShippingOption } from '@/app/api/payment.api';
import { CheckoutFormData } from '@/app/schema/billingform.schema';
import { isSilentAuthError } from '@repo/shared';
import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useRef } from 'react';
import { buildPreviewAddressPayload, isPreviewAddressComplete } from '../checkout-address.utils';

export type CheckoutPreviewData = {
  subtotal: number;
  discountAmount: number;
  bulkDiscountAmount: number;
  shippingFee: number;
  vatAmount: number;
  totalAmount: number;
  coupon_code: string | null;
  shippingOptions: CheckoutShippingOption[];
  selectedShippingServiceId: string | null;
  codAvailable: boolean;
  loyaltyRedemption: {
    requested_points: number;
    usable_points: number;
    effective_points: number;
    discount_amount: number;
    max_discount_amount: number;
    redemption_mode: string;
  } | null;
};

type CheckoutPreviewCartItem = {
  id: string;
};

type UseCheckoutPreviewParams = {
  mounted: boolean;
  selectedItemIds: string[] | null | undefined;
  items: CheckoutPreviewCartItem[];
  appliedCoupon: string;
  canUseLoyalty: boolean;
  loyaltyPoints: number;
  previewFormData: Partial<CheckoutFormData>;
  setPreviewData: Dispatch<SetStateAction<CheckoutPreviewData | null>>;
  setIsPreviewLoading: Dispatch<SetStateAction<boolean>>;
  selectedShippingServiceId: string;
  setSelectedShippingServiceId: Dispatch<SetStateAction<string>>;
  onCouponRejected: (message: string) => void;
  onLoyaltyRejected: (message: string) => void;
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

export function useCheckoutPreview({
  mounted,
  selectedItemIds,
  items,
  appliedCoupon,
  canUseLoyalty,
  loyaltyPoints,
  previewFormData,
  setPreviewData,
  setIsPreviewLoading,
  selectedShippingServiceId,
  setSelectedShippingServiceId,
  onCouponRejected,
  onLoyaltyRejected,
}: UseCheckoutPreviewParams) {
  const prevCouponRef = useRef<string>('');
  const lastPreviewRequestSignatureRef = useRef<string>('');
  const inFlightPreviewRequestSignatureRef = useRef<string>('');
  const autoSelectedPreviewSignatureRef = useRef<string>('');

  useEffect(() => {
    let isActive = true;

    const fetchPreview = async () => {
      if (!mounted) return;

      const validSelectedIds = (selectedItemIds || []).filter((id) =>
        items.some((item) => item.id === id),
      );
      const cartItemIds =
        validSelectedIds.length > 0 ? validSelectedIds : items.map((item) => item.id);

      if (cartItemIds.length === 0) return;

      const previewData = previewFormData as CheckoutFormData;

      if (!isPreviewAddressComplete(previewData)) {
        setPreviewData(null);
        setSelectedShippingServiceId('');
        lastPreviewRequestSignatureRef.current = '';
        inFlightPreviewRequestSignatureRef.current = '';
        autoSelectedPreviewSignatureRef.current = '';
        setIsPreviewLoading(false);
        return;
      }

      const payload = {
        selected_item_ids: cartItemIds,
        coupon_code: appliedCoupon || undefined,
        loyalty_points: canUseLoyalty && loyaltyPoints > 0 ? loyaltyPoints : undefined,
        shipping_service_id: selectedShippingServiceId || undefined,
        ...buildPreviewAddressPayload(previewData),
      };
      const payloadSignature = JSON.stringify(payload);

      if (
        lastPreviewRequestSignatureRef.current === payloadSignature ||
        inFlightPreviewRequestSignatureRef.current === payloadSignature
      ) {
        return;
      }

      if (autoSelectedPreviewSignatureRef.current === payloadSignature) {
        autoSelectedPreviewSignatureRef.current = '';
        lastPreviewRequestSignatureRef.current = payloadSignature;
        return;
      }

      inFlightPreviewRequestSignatureRef.current = payloadSignature;
      setIsPreviewLoading(true);

      try {
        const response = await paymentApi.previewCheckout(payload);
        if (isActive && response.data.success) {
          lastPreviewRequestSignatureRef.current = payloadSignature;
          const nextPreviewData = response.data.data;
          setPreviewData(nextPreviewData);

          const nextOptions = nextPreviewData.shippingOptions || [];
          const selectedStillAvailable = nextOptions.some(
            (option) => option.service.id === selectedShippingServiceId,
          );
          const nextSelectedShippingServiceId = nextPreviewData.selectedShippingServiceId || '';
          if (
            (!selectedShippingServiceId || !selectedStillAvailable) &&
            nextSelectedShippingServiceId !== selectedShippingServiceId
          ) {
            autoSelectedPreviewSignatureRef.current = JSON.stringify({
              ...payload,
              shipping_service_id: nextSelectedShippingServiceId || undefined,
            });
            setSelectedShippingServiceId(nextSelectedShippingServiceId);
          }

          prevCouponRef.current = response.data.data.coupon_code ?? prevCouponRef.current;
        }
      } catch (error: unknown) {
        console.error('[Checkout] Preview error:', error);
        lastPreviewRequestSignatureRef.current = '';

        if (!isActive || isSilentAuthError(error)) {
          return;
        }

        if (appliedCoupon && appliedCoupon !== prevCouponRef.current) {
          onCouponRejected(getApiErrorMessage(error, 'Could not apply coupon.'));
        }

        if (loyaltyPoints > 0) {
          onLoyaltyRejected(getApiErrorMessage(error, 'Could not apply loyalty points.'));
        }
      } finally {
        if (inFlightPreviewRequestSignatureRef.current === payloadSignature) {
          inFlightPreviewRequestSignatureRef.current = '';
        }

        if (isActive) {
          setIsPreviewLoading(false);
          prevCouponRef.current = appliedCoupon;
        }
      }
    };

    const timeoutId = window.setTimeout(fetchPreview, 700);

    return () => {
      isActive = false;
      window.clearTimeout(timeoutId);
    };
  }, [
    mounted,
    selectedItemIds,
    items,
    appliedCoupon,
    previewFormData,
    canUseLoyalty,
    loyaltyPoints,
    selectedShippingServiceId,
    onCouponRejected,
    onLoyaltyRejected,
    setIsPreviewLoading,
    setPreviewData,
    setSelectedShippingServiceId,
  ]);
}
