'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { couponApi } from '@/app/api/coupon.api';
import { loyaltyApi } from '@/app/api/loyalty.api';
import { paymentApi, type CheckoutShippingOption } from '@/app/api/payment.api';
import BillingForm from '@/app/components/checkout/BillingForm';
import CouponLoginToggles, { CustomToggleCard } from '@/app/components/checkout/CouponLoginToggles';
import { Coins } from 'lucide-react';
import OrderReview from '@/app/components/checkout/OrderReview';
import PaymentSection from '@/app/components/checkout/PaymentSection';
import ShippingOptions from '@/app/components/checkout/ShippingOptions';
import { useCart } from '@/app/hooks/useCart';
import { CheckoutFormData, checkoutSchema } from '@/app/schema/billingform.schema';
import mapStripeError from '@/lib/constants/stripe-code';
import { zodResolver } from '@hookform/resolvers/zod';
import { isSilentAuthError, toast } from '@repo/shared';
import { Checkbox } from '@repo/ui/checkbox';
import { useElements, useStripe } from '@stripe/react-stripe-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Resolver, SubmitErrorHandler, SubmitHandler, useForm } from 'react-hook-form';
import {
  buildCheckoutAddressPayload,
  buildPreviewAddressPayload,
  isPreviewAddressComplete,
} from './checkout-address.utils';
import CheckoutReloadWarning from './CheckoutReloadWarning';
import { useScrollToOffset } from '@/app/hooks/useScrollToOffset';

const PREVIEW_FIELD_NAMES = [
  'billing_address_id',
  'billing_email',
  'billing_company',
  'billing_first_name',
  'billing_last_name',
  'billing_receiver_name',
  'billing_phone',
  'billing_address_1',
  'billing_address_2',
  'billing_city',
  'billing_state',
  'billing_postcode',
  'billing_country',
  'ship_to_different',
  'shipping_company',
  'shipping_first_name',
  'shipping_last_name',
  'shipping_receiver_name',
  'shipping_phone',
  'shipping_address_1',
  'shipping_address_2',
  'shipping_city',
  'shipping_state',
  'shipping_postcode',
  'shipping_country',
] as const;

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
  const [loyaltyPointsInput, setLoyaltyPointsInput] = useState('');
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false);
  const [isCouponApplying, setIsCouponApplying] = useState(false);
  const [appliedCouponDiscount, setAppliedCouponDiscount] = useState(0);
  const [selectedShippingServiceId, setSelectedShippingServiceId] = useState<string>('');

  useEffect(() => {
    setMounted(true);
  }, []);

  const [previewData, setPreviewData] = useState<{
    subtotal: number;
    discountAmount: number;
    bulkDiscountAmount: number;
    shippingFee: number;
    vatAmount: number;
    totalAmount: number;
    coupon_code: string | null;
    shippingOptions: CheckoutShippingOption[];
    selectedShippingServiceId: string | null;
    loyaltyRedemption: {
      requested_points: number;
      usable_points: number;
      effective_points: number;
      discount_amount: number;
      max_discount_amount: number;
      redemption_mode: string;
    } | null;
  } | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');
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
  const loyaltyPoints = Number(loyaltyPointsInput) || 0;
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
  const hasCouponApplied = Boolean(appliedCoupon) || Boolean(previewData?.coupon_code);
  const canUseLoyalty =
    Boolean(user) &&
    Boolean(loyaltyData?.setting.is_enabled) &&
    Boolean(loyaltyData?.is_enabled_for_customer) &&
    (loyaltyData?.balance ?? 0) >=
      Number(loyaltyData?.setting.min_points_to_redeem ?? Number.POSITIVE_INFINITY) &&
    (!hasCouponApplied || Boolean(loyaltyData?.setting.allow_coupon_stacking)) &&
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

    // 1. Get base subtotal before loyalty. Before address preview exists, use local cart totals
    // so loyalty can be estimated immediately.
    const subtotal = previewData ? previewData.subtotal : getSelectedSubtotalPrice();

    // 2. Discounts already applied before loyalty
    const appliedDiscount = previewData
      ? Math.max(
          0,
          previewData.discountAmount - (previewData.loyaltyRedemption?.discount_amount ?? 0),
        )
      : getSelectedDiscountAmount() + appliedCouponDiscount;
    const baseSubtotal = Math.max(0, subtotal - appliedDiscount);

    // 3. Determine Base Amount explicitly based on Admin Settings
    const shippingFee = previewData ? previewData.shippingFee : 0;
    const redemptionMode = loyaltyData.setting.redemption_mode;

    let baseAmount = baseSubtotal; // Default fallback
    if (redemptionMode === 'ORDER_DISCOUNT') {
      baseAmount = baseSubtotal + shippingFee;
    } else if (redemptionMode === 'PRODUCT_SUBTOTAL') {
      baseAmount = baseSubtotal;
    }

    // 4. Max discount amount
    const maxPercent = loyaltyData.setting.max_redeem_percent ?? 0;
    const maxDiscount = baseAmount * (maxPercent / 100);

    // 5. Max useful points
    const pointValue = Number(loyaltyData.setting.point_value) || 0.01;
    const maxPointsNeeded = pointValue > 0 ? Math.floor(maxDiscount / pointValue) : 0;

    // 6. Cap by total user balance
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
    loyaltyData,
    previewData,
    getSelectedSubtotalPrice,
    getSelectedDiscountAmount,
    appliedCouponDiscount,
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

  const handleLoyaltyPointsChange = (value: string) => {
    if (!value) {
      setLoyaltyPointsInput('');
      return;
    }

    const points = Math.max(0, Math.floor(Number(value) || 0));
    setLoyaltyPointsInput(String(Math.min(points, loyaltyLimit.maxAllowedPoints)));
  };

  const showLoyaltyAppliedToast = useCallback((points: number, discount: number) => {
    if (points <= 0 || discount <= 0) {
      return;
    }

    prevLoyaltyToastRef.current = `${points}:${discount}`;
    toast.success(`${points.toLocaleString()} loyalty points applied.`, {
      description: `Estimated discount: £${discount.toFixed(2)}.`,
    });
  }, []);

  const handleUseAllLoyaltyPoints = () => {
    const points = loyaltyLimit.maxAllowedPoints;
    const discount = estimateLoyaltyDiscount(points);

    setLoyaltyPointsInput(String(points));
    showLoyaltyAppliedToast(points, discount);
  };

  const handleClearLoyaltyPoints = () => {
    if (!loyaltyPointsInput) {
      return;
    }

    setLoyaltyPointsInput('');
    prevLoyaltyToastRef.current = '';
    toast.success('Loyalty points removed.');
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

  const calculateValidatedCouponDiscount = (validationData: {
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
  }) => {
    const coupon = validationData.coupon;
    if (!coupon) return 0;

    const applicableSubtotal = Number(
      validationData.applicable_subtotal ?? getSelectedSubtotalPrice(),
    );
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

  const handleApplyCoupon = async (code: string) => {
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
      const response = await couponApi.validate({
        code: nextCode,
        subtotal: getSelectedSubtotalPrice(),
        items: selectedItems.map((item) => ({
          product_id: item.product_id,
          category_id: item.category_id ?? '',
          quantity: item.quantity,
          total_price: item.line_subtotal,
        })),
      });
      const validationData = response.data.data ?? response.data;

      setAppliedCoupon(nextCode);
      setAppliedCouponDiscount(calculateValidatedCouponDiscount(validationData));
      toast.success(`Coupon "${nextCode}" applied!`);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Could not apply coupon.'));
      setAppliedCoupon('');
      setAppliedCouponDiscount(0);
    } finally {
      setIsCouponApplying(false);
    }
  };

  useEffect(() => {
    if (hasNonStackableBulkCoupon && appliedCoupon) {
      setAppliedCoupon('');
      setAppliedCouponDiscount(0);
      toast.error('Coupon removed because it cannot be combined with this quantity discount.');
    }

    if (hasNonStackableBulkLoyalty && loyaltyPointsInput) {
      setLoyaltyPointsInput('');
      toast.error(
        'Loyalty points removed because they cannot be combined with this quantity discount.',
      );
    }
  }, [hasNonStackableBulkCoupon, hasNonStackableBulkLoyalty, appliedCoupon, loyaltyPointsInput]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { dirtyFields, errors, isDirty, touchedFields },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema) as Resolver<CheckoutFormData>,
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      create_account: false,
      ship_to_different: false,
      confirm_order: false,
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
  const prevCouponRef = useRef<string>('');
  const prevLoyaltyToastRef = useRef<string>('');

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
        setIsPreviewLoading(false);
        return;
      }

      setIsPreviewLoading(true);

      try {
        const payload = {
          selected_item_ids: cartItemIds,
          coupon_code: appliedCoupon || undefined,
          loyalty_points: canUseLoyalty && loyaltyPoints > 0 ? loyaltyPoints : undefined,
          shipping_service_id: selectedShippingServiceId || undefined,
          ...buildPreviewAddressPayload(previewData),
        };

        const response = await paymentApi.previewCheckout(payload);
        if (isActive && response.data.success) {
          const nextPreviewData = response.data.data;
          setPreviewData(nextPreviewData);

          const nextOptions = nextPreviewData.shippingOptions || [];
          const selectedStillAvailable = nextOptions.some(
            (option) => option.service.id === selectedShippingServiceId,
          );
          if (!selectedShippingServiceId || !selectedStillAvailable) {
            setSelectedShippingServiceId(nextPreviewData.selectedShippingServiceId || '');
          }

          prevCouponRef.current = response.data.data.coupon_code ?? prevCouponRef.current;
        }
      } catch (error: unknown) {
        console.error('[Checkout] Preview error:', error);

        if (!isActive) {
          return;
        }

        if (isSilentAuthError(error)) {
          return;
        }

        if (appliedCoupon && appliedCoupon !== prevCouponRef.current) {
          interface ApiError {
            response?: {
              data?: {
                message?: string;
                error?: { message?: string };
              };
            };
            message?: string;
          }

          const err = error as ApiError;
          const message =
            err.response?.data?.error?.message ||
            err.response?.data?.message ||
            err.message ||
            'Could not apply coupon.';
          toast.error(message);
          setAppliedCoupon('');
        }

        if (loyaltyPoints > 0) {
          const err = error as {
            response?: { data?: { error?: { message?: string }; message?: string } };
            message?: string;
          };
          const message =
            err.response?.data?.error?.message ||
            err.response?.data?.message ||
            err.message ||
            'Could not apply loyalty points.';
          toast.error(message);
          setLoyaltyPointsInput('');
        }
      } finally {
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
  ]);

  const onSubmit: SubmitHandler<CheckoutFormData> = async (data) => {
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
  const isPlaceOrderDisabled =
    isSubmitting || !paymentMethod || (paymentMethod === 'STRIPE' && !stripe) || !confirmOrder;

  const renderPlaceOrderButton = (className = '') => (
    <button
      type="submit"
      form="checkout-form"
      disabled={isPlaceOrderDisabled}
      className={`w-full bg-primary-400 text-white py-4 lg:py-5 rounded-none font-semibold text-sm sm:text-base lg:text-xl hover:bg-primary-500 transition-all duration-500 ease-out disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:lg:translate-y-2 active:lg:scale-[0.98] uppercase tracking-[0.12em] sm:tracking-[0.18em] lg:tracking-[0.2em] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10 overflow-hidden group shadow-[0_-8px_30px_-15px_rgba(0,0,0,0.3)] lg:shadow-xl hover:lg:shadow-primary-500/20 ${className}`}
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
          <span className="relative z-10 shrink-0 font-black text-lg sm:text-xl lg:text-2xl group-hover:scale-110 transition-transform duration-500">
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
              <p className="font-semibold uppercase tracking-[0.16em] text-amber-900">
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
                  className="font-semibold underline underline-offset-4 cursor-pointer"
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
                        className="h-10 border border-primary-400 px-4 text-xs font-semibold uppercase tracking-widest text-primary-400 transition-colors hover:bg-primary-400 hover:text-white shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={handleUseAllLoyaltyPoints}
                        disabled={!canUseLoyalty || loyaltyLimit.maxPercent === 0}
                      >
                        Use all
                      </button>
                      {loyaltyPointsInput && (
                        <button
                          type="button"
                          className="h-10 px-3 text-xs font-semibold uppercase tracking-widest text-zinc-400 hover:text-zinc-700 shrink-0"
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
                        <p className="font-semibold text-primary-600 flex items-center gap-1.5">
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
              <p className="text-base font-semibold text-primary-400 uppercase tracking-[0.2em] lg:text-2xl text-center">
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
          <h3 className="text-2xl font-semibold tracking-tight text-primary-400 mb-2">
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
