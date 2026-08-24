'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { loyaltyApi } from '@/app/api/loyalty.api';
import { paymentApi } from '@/app/api/payment.api';
import { shippingApi } from '@/app/api/shipping.api';
import BillingForm from '@/app/components/checkout/BillingForm';
import CouponLoginToggles, { CustomToggleCard } from '@/app/components/checkout/CouponLoginToggles';
import OrderReview from '@/app/components/checkout/OrderReview';
import PaymentSection from '@/app/components/checkout/PaymentSection';
import ShippingOptions from '@/app/components/checkout/ShippingOptions';
import { useCart } from '@/app/hooks/useCart';
import { useScrollToOffset } from '@/app/hooks/useScrollToOffset';
import { CheckoutFormData, checkoutSchema } from '@/app/schema/billingform.schema';
import { PREVIEW_FIELD_NAMES } from '@/app/views/checkout/types/preview-filed';
import mapStripeError from '@/lib/constants/stripe-code';
import { PAYMENT_DISABLED } from '@/lib/payment-config';
import { zodResolver } from '@hookform/resolvers/zod';
import { isSilentAuthError, toast } from '@repo/shared';
import { Checkbox } from '@repo/ui/checkbox';
import { useElements, useStripe } from '@stripe/react-stripe-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Resolver, SubmitErrorHandler, SubmitHandler, useForm } from 'react-hook-form';
import { buildCheckoutAddressPayload, isPreviewAddressComplete } from './checkout-address.utils';
import CheckoutReloadWarning from './CheckoutReloadWarning';
import { resolveCodPostcodeEligibility } from './cod-postcode-eligibility';
import { useCheckoutCoupon } from './hooks/useCheckoutCoupon';
import { useCheckoutLoyalty } from './hooks/useCheckoutLoyalty';
import { CheckoutPreviewData, useCheckoutPreview } from './hooks/useCheckoutPreview';

function buildShippingDestinationLabel(data: Partial<CheckoutFormData>) {
  const city = data.ship_to_different ? data.shipping_city : data.billing_city;
  const postcode = data.ship_to_different ? data.shipping_postcode : data.billing_postcode;

  return [city, postcode]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(', ');
}

interface CheckoutFormContentProps {
  onSetSuccess: (orderCode: string) => void;
}

export default function CheckoutFormContent({ onSetSuccess }: CheckoutFormContentProps) {
  const stripe = useStripe();
  const elements = useElements();
  const {
    items,
    getSelectedTotalPrice,
    getSelectedSubtotalPrice,
    getSelectedDiscountAmount,
    selectedItemIds,
    clearSelection,
  } = useCart();
  const [mounted, setMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [selectedShippingServiceId, setSelectedShippingServiceId] = useState<string>('');
  const [isExpressCheckoutAmountReady, setIsExpressCheckoutAmountReady] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [previewData, setPreviewData] = useState<CheckoutPreviewData | null>(null);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, setShowAuthModal } = useAuthStore();
  const { scrollToElement } = useScrollToOffset();
  const { data: loyaltyData } = useQuery({
    queryKey: ['loyalty', 'me'],
    queryFn: async () => {
      const response = await loyaltyApi.getMyLoyalty();
      return response.data.data;
    },
    enabled: Boolean(user),
    retry: false,
  });
  const {
    data: availableCodPostcodes = [],
    isLoading: isCodPostcodesLoading,
    isSuccess: isCodPostcodesLoaded,
  } = useQuery({
    queryKey: ['shipping', 'cod-postcodes', 'available'],
    queryFn: shippingApi.getAvailableCodPostcodes,
    staleTime: 5 * 60 * 1000,
  });
  const selectedBulkDiscounts = useMemo(() => {
    const selectedIds = selectedItemIds ?? items.map((item) => item.id);
    const discountByCouponId = new Map<
      string,
      NonNullable<(typeof items)[number]['applied_discount']>
    >();

    items
      .filter((item) => selectedIds.includes(item.id))
      .forEach((item) => {
        const discount = item.applied_discount;
        if (discount && !discountByCouponId.has(discount.coupon_id)) {
          discountByCouponId.set(discount.coupon_id, discount);
        }
      });

    return [...discountByCouponId.values()];
  }, [items, selectedItemIds]);
  const hasNonStackableBulkLoyalty = selectedBulkDiscounts.some(
    (discount) => !discount.allow_loyalty_stacking,
  );
  const hasNonStackableBulkCoupon = selectedBulkDiscounts.some(
    (discount) => !discount.allow_coupon_stacking,
  );
  const {
    appliedCoupon,
    appliedCouponDiscount,
    isCouponApplying,
    handleApplyCoupon,
    rejectCoupon,
  } = useCheckoutCoupon({
    items,
    selectedItemIds,
    selectedBulkDiscounts,
    hasNonStackableBulkCoupon,
    getSelectedSubtotalPrice,
  });
  const hasCouponApplied = Boolean(appliedCoupon) || Boolean(previewData?.coupon_code);
  const {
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
  } = useCheckoutLoyalty({
    user,
    loyaltyData,
    previewData,
    appliedCouponDiscount,
    hasCouponApplied,
    hasNonStackableBulkLoyalty,
    getSelectedSubtotalPrice,
    getSelectedDiscountAmount,
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    resetField,
    formState: { dirtyFields, errors, isDirty, touchedFields },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema) as Resolver<CheckoutFormData>,
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      create_account: false,
      ship_to_different: false,
      confirm_order: false,
      out_of_stock_action: 'REFUND_AND_SHIP_REMAINDER',
      billing_country: 'GB',
      billing_email: user?.email || '',
    },
  });

  const shipToDifferent = watch('ship_to_different');
  const paymentMethod = watch('payment_method');
  const billingEmail = watch('billing_email');
  const confirmOrder = watch('confirm_order');
  const hasUnsavedCheckoutData =
    isDirty ||
    Boolean(appliedCoupon) ||
    Boolean(loyaltyPointsInput) ||
    Boolean(selectedShippingServiceId);
  const shouldWarnBeforeLeaving = mounted && hasUnsavedCheckoutData && !isSubmitting;

  const handleConfirmOrderChange = (checked: boolean | 'indeterminate') => {
    setValue('confirm_order', checked === true, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };

  useEffect(() => {
    if (
      user?.email &&
      !billingEmail &&
      !dirtyFields.billing_email &&
      !touchedFields.billing_email
    ) {
      setValue('billing_email', user.email, {
        shouldDirty: false,
        shouldTouch: false,
        shouldValidate: true,
      });
    }
  }, [user?.email, billingEmail, dirtyFields.billing_email, touchedFields.billing_email, setValue]);

  const previewFieldValues = watch(PREVIEW_FIELD_NAMES);
  const previewFieldSignature = PREVIEW_FIELD_NAMES.map(
    (_, index) => `${previewFieldValues[index] ?? ''}`,
  ).join('|');
  const previewFormData = useMemo(
    () =>
      Object.fromEntries(
        PREVIEW_FIELD_NAMES.map((fieldName, index) => [fieldName, previewFieldValues[index]]),
      ) as Partial<CheckoutFormData>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [previewFieldSignature],
  );
  const isAddressReadyForPreview = isPreviewAddressComplete(previewFormData as CheckoutFormData);
  const codPostcodePatterns = useMemo(
    () => availableCodPostcodes.map((postcode) => postcode.postcode_pattern),
    [availableCodPostcodes],
  );
  const deliveryPostcode = previewFormData.ship_to_different
    ? previewFormData.shipping_postcode
    : previewFormData.billing_postcode;
  const codPostcodeEligibility = useMemo(
    () => resolveCodPostcodeEligibility(deliveryPostcode, codPostcodePatterns),
    [codPostcodePatterns, deliveryPostcode],
  );
  const isCodPostcodeIneligible =
    isCodPostcodesLoaded &&
    codPostcodePatterns.length > 0 &&
    codPostcodeEligibility === 'ineligible';
  const isCodEligibilityResolved = isAddressReadyForPreview && previewData !== null;
  const codDisabled =
    (isCodPostcodesLoaded && codPostcodePatterns.length === 0) ||
    isCodPostcodeIneligible ||
    (isCodEligibilityResolved && previewData.codAvailable !== true);
  const codDisabledReason =
    isCodPostcodesLoaded && codPostcodePatterns.length === 0
      ? 'Cash on Delivery is currently unavailable.'
      : isCodPostcodeIneligible || (isCodEligibilityResolved && previewData.codAvailable !== true)
        ? 'Not available for your delivery postcode.'
        : undefined;

  useEffect(() => {
    setPreviewData(null);
  }, [previewFieldSignature]);

  useEffect(() => {
    if (paymentMethod !== 'CASH_ON_DELIVERY' || !codDisabled) return;

    resetField('payment_method');
    toast.error('Cash on Delivery is not available for the selected delivery postcode.');
  }, [codDisabled, paymentMethod, resetField]);
  const shippingDestinationLabel = useMemo(
    () => buildShippingDestinationLabel(previewFormData),
    [previewFormData],
  );
  const loyaltyNoticeType =
    hasNonStackableBulkLoyalty || (hasCouponApplied && !loyaltyData?.setting.allow_coupon_stacking)
      ? 'error'
      : !isAddressReadyForPreview
        ? 'info'
        : null;
  const loyaltyBlockedReason = hasNonStackableBulkLoyalty
    ? 'Loyalty points cannot be combined with the selected quantity discount.'
    : hasCouponApplied && !loyaltyData?.setting.allow_coupon_stacking
      ? 'Loyalty points cannot be combined with coupon codes.'
      : !isAddressReadyForPreview
        ? 'Points can be entered now. Final discount will update after delivery details are complete.'
        : null;
  useCheckoutPreview({
    mounted,
    selectedItemIds,
    items,
    appliedCoupon,
    previewFormData,
    canUseLoyalty,
    loyaltyPoints,
    setPreviewData,
    setIsPreviewLoading,
    selectedShippingServiceId,
    setSelectedShippingServiceId,
    onCouponRejected: rejectCoupon,
    onLoyaltyRejected: rejectLoyalty,
  });

  const onSubmit: SubmitHandler<CheckoutFormData> = async (data) => {
    if (PAYMENT_DISABLED) {
      toast.error('Payments are currently disabled. Please contact support.');
      return;
    }

    if (data.payment_method === 'CASH_ON_DELIVERY' && codDisabled) {
      resetField('payment_method');
      toast.error('Cash on Delivery is not available for the selected delivery postcode.');
      return;
    }

    // 1. Validate loyalty points minimum before proceeding
    const minPoints = loyaltyData?.setting.min_points_to_redeem ?? 0;
    if (canUseLoyalty && loyaltyPoints > 0 && loyaltyPoints < minPoints) {
      toast.error(`Minimum ${minPoints} points required to redeem a discount.`);
      return;
    }

    const isStripeMethod = data.payment_method === 'STRIPE';

    if (isStripeMethod && (!stripe || !elements)) {
      toast.error(
        'Card payments are not available. Please use Cash on Delivery or contact support.',
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const validSelectedIds = (selectedItemIds || []).filter((id) =>
        items.some((item) => item.id === id),
      );
      const cartItemIds =
        validSelectedIds.length > 0 ? validSelectedIds : items.map((item) => item.id);

      const addressPayload = buildCheckoutAddressPayload(data);

      const handleSuccessRedirect = (orderCode: string) => {
        toast.success('Order placed successfully', {
          description: `Order #${orderCode} has been created.`,
        });
        queryClient.setQueryData(['cart'], (oldData: { items: { id: string }[] } | undefined) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            items: oldData.items.filter((item) => !cartItemIds.includes(item.id)),
          };
        });
        clearSelection();

        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ['cart'] });
          queryClient.invalidateQueries({ queryKey: ['loyalty', 'me'] });
        }, 2000);

        onSetSuccess(orderCode);
        router.push(`/checkout/order-success?order_code=${orderCode}`);
      };

      if (isStripeMethod) {
        const submitResult = await elements!.submit();
        if (submitResult.error) {
          toast.error(submitResult.error.message || 'Please complete your payment details.');
          setIsSubmitting(false);
          return;
        }

        const response = await paymentApi.createPaymentIntent({
          selected_item_ids: cartItemIds,
          payment_method: 'STRIPE',
          coupon_code: appliedCoupon || undefined,
          loyalty_points: canUseLoyalty && loyaltyPoints > 0 ? loyaltyPoints : undefined,
          shipping_service_id: selectedShippingServiceId || undefined,
          out_of_stock_action: data.out_of_stock_action,
          ...addressPayload,
        });

        const { client_secret } = response.data.data.payment;
        const { order_code } = response.data.data.order;

        if (!client_secret) {
          if (previewData?.totalAmount === 0 || Number(response.data.data.payment.amount) === 0) {
            handleSuccessRedirect(order_code);
            return;
          }

          toast.error('Failed to initialize payment. Please try again.');
          setIsSubmitting(false);
          return;
        }

        const result = await stripe!.confirmPayment({
          elements: elements!,
          clientSecret: client_secret!,
          confirmParams: {
            return_url: `${window.location.origin}/checkout/order-success?order_code=${order_code}`,
          },
          redirect: 'if_required',
        });

        if (result.error) {
          toast.error(mapStripeError(result.error.code));
          setIsSubmitting(false);
          return;
        }

        if (result.paymentIntent?.status !== 'succeeded') {
          const status = result.paymentIntent?.status;

          if (status === 'processing') {
            toast('Payment is processing. We will update your order once Stripe confirms it.');
          } else {
            toast.error('Payment has not been completed yet. Please try again.');
          }

          setIsSubmitting(false);
          return;
        }

        handleSuccessRedirect(order_code);
      } else {
        const response = await paymentApi.createPaymentIntent({
          selected_item_ids: cartItemIds,
          payment_method: 'CASH_ON_DELIVERY',
          coupon_code: appliedCoupon || undefined,
          loyalty_points: canUseLoyalty && loyaltyPoints > 0 ? loyaltyPoints : undefined,
          shipping_service_id: selectedShippingServiceId || undefined,
          out_of_stock_action: data.out_of_stock_action,
          ...addressPayload,
        });

        const { order_code } = response.data.data.order;
        handleSuccessRedirect(order_code);
      }
    } catch (error: unknown) {
      console.error('[Checkout] onSubmit error:', error);

      if (isSilentAuthError(error)) {
        setIsSubmitting(false);
        return;
      }

      const axiosError = error as {
        response?: { data?: { error?: { message?: string }; message?: string } };
        message?: string;
      };
      const message =
        axiosError.response?.data?.error?.message ||
        axiosError.response?.data?.message ||
        axiosError.message ||
        'Something went wrong. Please try again.';

      if (message.toLowerCase().includes('cart is not valid')) {
        await queryClient.invalidateQueries({ queryKey: ['cart'] });
        toast.error('Your cart has changed. Please review your items and try again.');
        router.push('/cart');
        return;
      }

      if (message.toLowerCase().includes('available in stock')) {
        await queryClient.invalidateQueries({ queryKey: ['cart'] });
      }

      toast.error(message);
      setIsSubmitting(false);
    }
  };

  const onError: SubmitErrorHandler<CheckoutFormData> = (formErrors) => {
    const hasBillingErrors = Object.keys(formErrors).some(
      (key) =>
        key.startsWith('billing_') || key === 'account_password' || key.startsWith('shipping_'),
    );

    if (hasBillingErrors) {
      setTimeout(() => {
        const container = document.querySelector('.billing-form-container');
        if (container) {
          scrollToElement(container, { offset: 20 });
        }
      }, 50);
    } else {
      const firstErrorKey = Object.keys(formErrors)[0];
      if (firstErrorKey) {
        const errorElements = document.getElementsByName(firstErrorKey);
        const errorElement = errorElements[0];
        if (errorElement) {
          scrollToElement(errorElement, { offset: 100 });
        }
      }
    }
  };

  const orderTotal =
    previewData?.totalAmount ??
    Math.max(0, getSelectedTotalPrice() - appliedCouponDiscount - localLoyaltyDiscount);
  const stripeAmountInMinorUnits = Math.round(orderTotal * 100);

  useEffect(() => {
    let isCurrent = true;

    if (!elements || !previewData || isPreviewLoading || stripeAmountInMinorUnits <= 0) {
      setIsExpressCheckoutAmountReady(false);
      return () => {
        isCurrent = false;
      };
    }

    setIsExpressCheckoutAmountReady(false);
    void elements
      .update({ amount: stripeAmountInMinorUnits })
      .then(() => {
        if (isCurrent) setIsExpressCheckoutAmountReady(true);
      })
      .catch((error: unknown) => {
        console.error('Stripe Elements amount update failed:', error);
        if (isCurrent) setIsExpressCheckoutAmountReady(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [elements, isPreviewLoading, previewData, stripeAmountInMinorUnits]);

  const isPlaceOrderDisabled =
    PAYMENT_DISABLED ||
    isSubmitting ||
    !paymentMethod ||
    (paymentMethod === 'CASH_ON_DELIVERY' && codDisabled) ||
    (paymentMethod === 'STRIPE' && !stripe) ||
    !confirmOrder;

  const renderPlaceOrderButton = (className = '') => (
    <button
      type="submit"
      form="checkout-form"
      disabled={isPlaceOrderDisabled}
      className={`w-full bg-primary-400 text-white py-4 lg:py-5 rounded-none font-medium text-sm sm:text-base lg:text-xl hover:bg-primary-500 transition-all duration-500 ease-out disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:lg:translate-y-2 active:lg:scale-[0.98] uppercase tracking-[0.12em] sm:tracking-[0.18em] lg:tracking-[0.2em] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10 overflow-hidden group shadow-[0_-8px_30px_-15px_rgba(0,0,0,0.3)] lg:shadow-xl hover:lg:shadow-primary-500/20 ${className}`}
    >
      {isSubmitting ? (
        <div className="flex items-center justify-center w-full gap-3">
          <div className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          <span className="animate-pulse">Processing...</span>
        </div>
      ) : (
        <>
          <span className="relative z-10 group-hover:translate-x-1 transition-transform duration-500 text-nowrap">
            Place Order
          </span>
          <div className="hidden h-px bg-white/20 transition-all duration-500 lg:block lg:w-12 lg:group-hover:w-16" />
          <span className="relative z-10 shrink-0 font-medium text-lg sm:text-xl lg:text-2xl group-hover:scale-110 transition-transform duration-500">
            £{orderTotal.toFixed(2)}
          </span>
        </>
      )}
    </button>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
      <CheckoutReloadWarning enabled={shouldWarnBeforeLeaving} />

      <div className="lg:col-span-7 space-y-8">
        <form
          id="checkout-form"
          onSubmit={handleSubmit(onSubmit, onError)}
          noValidate
          className="space-y-8"
        >
          {!user && (
            <div className="border border-amber-200 bg-amber-50/70 px-6 py-5 text-sm">
              <p className="font-medium uppercase tracking-[0.16em] text-amber-900">
                Checkout as Guest
              </p>
              <p className="mt-2 text-amber-800">
                You can place this order without signing in. Use your email address to receive
                invoice and order updates.
              </p>
              <p className="mt-2 text-zinc-900">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="font-medium underline underline-offset-4 cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            </div>
          )}

          <CouponLoginToggles
            onApplyCoupon={handleApplyCoupon}
            isApplying={isCouponApplying}
            appliedCouponCode={appliedCoupon || undefined}
            disabledReason={
              hasNonStackableBulkCoupon
                ? 'Coupon codes cannot be combined with the selected quantity discount.'
                : undefined
            }
          />

          {user && loyaltyData?.setting.is_enabled && loyaltyData.is_enabled_for_customer && (
            <div className="space-y-2 mb-2">
              <CustomToggleCard
                icon={Coins}
                title="LOYALTY POINTS"
                linkText={`Available: ${(loyaltyData.balance ?? 0).toLocaleString()} points`}
                isOpen={isLoyaltyOpen}
                onToggle={() => setIsLoyaltyOpen(!isLoyaltyOpen)}
              >
                <div className="space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1 grow mr-4">
                      <p className="text-xs text-zinc-500">
                        Use your accrued loyalty points to redeem discount on this order.
                      </p>
                      {loyaltyBlockedReason && (
                        <p
                          className={`text-xs font-medium mt-1 ${
                            loyaltyNoticeType === 'error' ? 'text-rose-600' : 'text-amber-700'
                          }`}
                        >
                          {loyaltyBlockedReason}
                        </p>
                      )}
                      {loyaltyPoints > 0 &&
                        loyaltyPoints < Number(loyaltyData.setting.min_points_to_redeem) && (
                          <p className="text-xs text-rose-600 font-medium mt-1 animate-in fade-in slide-in-from-top-1 duration-200">
                            Minimum {loyaltyData.setting.min_points_to_redeem} points required.
                          </p>
                        )}
                      {loyaltyLimit.maxPercent === 0 && (
                        <p className="text-xs text-rose-600 font-medium mt-1">
                          Loyalty point redemption is currently unavailable.
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 sm:min-w-[320px] justify-end">
                      <input
                        type="number"
                        min={loyaltyData.setting.min_points_to_redeem}
                        max={loyaltyLimit.maxAllowedPoints}
                        step={1}
                        value={loyaltyPointsInput}
                        onChange={(event) => handleLoyaltyPointsChange(event.target.value)}
                        placeholder={`Min ${loyaltyData.setting.min_points_to_redeem}`}
                        disabled={!canUseLoyalty || loyaltyLimit.maxPercent === 0}
                        className="h-10 w-36 border border-zinc-200 px-3 text-sm outline-none focus:border-primary-400 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-400"
                      />
                      <button
                        type="button"
                        className="h-10 border border-primary-400 px-4 text-xs font-medium uppercase tracking-widest text-primary-400 transition-colors hover:bg-primary-400 hover:text-white shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={handleUseAllLoyaltyPoints}
                        disabled={!canUseLoyalty || loyaltyLimit.maxPercent === 0}
                      >
                        Use all
                      </button>
                      {loyaltyPointsInput && (
                        <button
                          type="button"
                          className="h-10 px-3 text-xs font-medium uppercase tracking-widest text-zinc-400 hover:text-zinc-700 shrink-0"
                          onClick={handleClearLoyaltyPoints}
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {loyaltyLimit.isCappedByStoreLimit &&
                    loyaltyPoints === loyaltyLimit.maxPointsNeeded && (
                      <div className="rounded-lg border border-primary-100 bg-primary-50/10 p-3 text-xs text-zinc-600 space-y-1">
                        <p className="font-medium text-primary-600 flex items-center gap-1.5">
                          ✨ Maximum useful points applied
                        </p>
                        <p className="leading-relaxed text-zinc-500">
                          The input is automatically capped at{' '}
                          <strong>{loyaltyLimit.maxPointsNeeded.toLocaleString()} points</strong>{' '}
                          because this is the maximum amount needed to get the highest allowable
                          discount of {loyaltyLimit.maxPercent}% (
                          <strong>£{loyaltyLimit.maxDiscount.toFixed(2)}</strong>) for this order.
                          Any extra points in your balance will remain untouched.
                        </p>
                      </div>
                    )}
                </div>
              </CustomToggleCard>
            </div>
          )}

          <div className="bg-white shadow-sm overflow-hidden">
            <BillingForm
              register={register}
              errors={errors}
              setValue={setValue}
              shipToDifferent={shipToDifferent}
              setShipToDifferent={(val) => setValue('ship_to_different', val)}
            />
          </div>

          <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
            <ShippingOptions
              register={register}
              shippingOptions={previewData?.shippingOptions}
              selectedShippingServiceId={selectedShippingServiceId}
              onShippingServiceChange={setSelectedShippingServiceId}
              isShippingLoading={isPreviewLoading}
              isAddressReady={isAddressReadyForPreview}
            />
          </div>

          <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
            <PaymentSection
              selectedMethod={paymentMethod}
              codDisabled={codDisabled}
              codDisabledReason={codDisabledReason}
              codPostcodePatterns={codPostcodePatterns}
              codPostcodesLoading={isCodPostcodesLoading}
              expressCheckoutEnabled={isExpressCheckoutAmountReady}
              onExpressConfirm={() => handleSubmit(onSubmit, onError)()}
              onSelect={(val) =>
                setValue('payment_method', val as 'STRIPE' | 'CASH_ON_DELIVERY', {
                  shouldDirty: true,
                  shouldTouch: true,
                  shouldValidate: true,
                })
              }
              error={errors.payment_method?.message}
            />
          </div>

          <div className="bg-white py-4 px-6 md:p-8 border border-zinc-100 shadow-sm space-y-4">
            <div>
              <p className="text-base font-medium text-primary-400 uppercase tracking-[0.2em] lg:text-2xl text-center">
                Confirm Order
              </p>
              <p className="mt-2 text-sm text-gray-500">
                Please review your contact information, shipping details, and order total before
                continuing to payment.
              </p>
            </div>

            <label className="group flex items-start gap-3 cursor-pointer">
              <Checkbox
                checked={confirmOrder}
                onCheckedChange={handleConfirmOrderChange}
                aria-label="Confirm order details"
                className="mt-0.5"
              />
              <span className="text-sm text-primary-400 transition-colors duration-200 group-hover:text-primary-500">
                I confirm that my email, delivery address, and selected items are correct.
              </span>
            </label>

            <div
              className={`overflow-hidden transition-all duration-200 ease-out ${
                errors.confirm_order
                  ? 'max-h-10 opacity-100 visible'
                  : 'max-h-0 opacity-0 invisible'
              }`}
            >
              <p
                aria-live="polite"
                className={`pt-1 text-xs text-red-500 transition-all duration-200 ${
                  errors.confirm_order ? 'translate-y-0' : '-translate-y-1'
                }`}
              >
                {errors.confirm_order?.message}
              </p>
            </div>
          </div>

          {renderPlaceOrderButton('hidden lg:flex lg:mt-6')}
        </form>
      </div>

      {isSubmitting && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-md z-9999 flex flex-col items-center justify-center animate-in fade-in duration-500 overflow-hidden">
          <div className="relative w-24 h-24 mb-8">
            <div className="absolute inset-0 border-4 border-zinc-100 rounded-full" />
            <div className="absolute inset-0 border-4 border-primary-500 rounded-full border-t-transparent animate-spin" />
          </div>
          <h3 className="text-2xl font-medium tracking-tight text-primary-400 mb-2">
            Processing Your Order
          </h3>
          <p className="text-zinc-500 animate-pulse text-xs">
            Please do not refresh the page or close the window...
          </p>
        </div>
      )}

      <div className="lg:col-span-5 relative">
        <div className="lg:sticky lg:top-10 space-y-6">
          <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
            <OrderReview
              previewData={previewData}
              isPreviewLoading={isPreviewLoading}
              appliedCouponCode={appliedCoupon || undefined}
              appliedCouponDiscount={appliedCouponDiscount}
              loyaltyDiscount={previewData ? 0 : localLoyaltyDiscount}
              loyaltyPoints={previewData ? 0 : loyaltyPoints}
              shippingDestinationLabel={shippingDestinationLabel}
            />
          </div>

          <div className="lg:hidden">{renderPlaceOrderButton('flex')}</div>

          <div className="h-6 md:h-0" />
        </div>
      </div>
    </div>
  );
}
