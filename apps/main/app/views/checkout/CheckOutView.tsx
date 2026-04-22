'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useCart } from '@/app/hooks/useCart';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import CheckoutSteps from '@/app/(shop)/checkout/components/CheckoutSteps';
import { paymentApi } from '@/app/api/payment.api';
import BillingForm from '@/app/components/checkout/BillingForm';
import CouponLoginToggles from '@/app/components/checkout/CouponLoginToggles';
import OrderReview from '@/app/components/checkout/OrderReview';
import PaymentSection from '@/app/components/checkout/PaymentSection';
import ShippingOptions from '@/app/components/checkout/ShippingOptions';
import { CheckoutFormData, checkoutSchema } from '@/app/schema/billingform.schema';
import mapStripeError from '@/lib/constants/stripe-code';
import { zodResolver } from '@hookform/resolvers/zod';
import { isSilentAuthError } from '@repo/shared';
import { Checkbox } from '@repo/ui/checkbox';
import { Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useRouter } from 'next/navigation';
import { Resolver, SubmitErrorHandler, SubmitHandler, useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const stripePublicKey = process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY;
// Must be a valid Stripe publishable key (starts with pk_test_ or pk_live_)
const isValidKey = stripePublicKey?.startsWith('pk_');

if (!isValidKey) {
  console.warn(
    '[Stripe] NEXT_PUBLIC_STRIPE_PUBLIC_KEY is missing or invalid. ' +
      'It must start with "pk_test_" or "pk_live_". Got:',
    stripePublicKey ? `${stripePublicKey.substring(0, 10)}...` : 'undefined',
  );
}

const stripePromise = isValidKey ? loadStripe(stripePublicKey!) : null;

function CheckoutFormContent({ onSetSuccess }: { onSetSuccess: (orderCode: string) => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const { items, getSelectedTotalPrice, selectedItemIds, clearSelection } = useCart();
  const [mounted, setMounted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [previewData, setPreviewData] = useState<{
    subtotal: number;
    discountAmount: number;
    shippingFee: number;
    totalAmount: number;
    coupon_code: string | null;
    codAvailability: {
      available: boolean;
      reason: string | null;
      minOrderValue?: number | null;
      maxOrderValue?: number | null;
    };
    address?: {
      country?: string;
      city?: string;
    };
  } | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isStickyVisible, setIsStickyVisible] = useState(false);
  const { user, setShowAuthModal } = useAuthStore();

  useEffect(() => {
    const handleScroll = () => setIsStickyVisible(window.scrollY > 100);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { dirtyFields, errors, touchedFields },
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
  const handleConfirmOrderChange = (checked: boolean | 'indeterminate') => {
    setValue('confirm_order', checked === true, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };

  // Dynamically set billing email if user logs in during checkout and it's currently empty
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

  // --- Checkout Preview Logic ---
  const billingAddressId = watch('billing_address_id');
  const billingCountry = watch('billing_country');
  const billingCity = watch('billing_city');
  const billingPostcode = watch('billing_postcode');
  const prevCouponRef = useRef<string>('');

  useEffect(() => {
    const fetchPreview = async () => {
      if (!mounted) return;

      const validSelectedIds = (selectedItemIds || []).filter((id) =>
        items.some((item) => item.id === id),
      );
      const cartItemIds =
        validSelectedIds.length > 0 ? validSelectedIds : items.map((item) => item.id);

      if (cartItemIds.length === 0) return;

      setIsPreviewLoading(true);
      try {
        const payload = {
          selected_item_ids: cartItemIds,
          address_id: billingAddressId,
          coupon_code: appliedCoupon || undefined,
          // Add basic address info if address_id not yet provided
          country: billingCountry,
          city: billingCity,
          postal_code: billingPostcode,
        };

        const response = await paymentApi.previewCheckout(payload);
        if (response.data.success) {
          setPreviewData(response.data.data);

          // If the user just applied a coupon, show success toast
          if (appliedCoupon && appliedCoupon !== prevCouponRef.current) {
            if (response.data.data.coupon_code) {
              toast.success(`Coupon "${appliedCoupon}" applied!`);
            } else {
              toast.error('Coupon is not valid for this order.');
            }
          }
        }
      } catch (error: unknown) {
        console.error('[Checkout] Preview error:', error);

        if (isSilentAuthError(error)) {
          return;
        }

        // If the error occurred while applying a coupon specifically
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
      } finally {
        setIsPreviewLoading(false);
        prevCouponRef.current = appliedCoupon;
      }
    };

    fetchPreview();
  }, [
    mounted,
    selectedItemIds,
    items,
    appliedCoupon,
    billingAddressId,
    billingCountry,
    billingCity,
    billingPostcode,
  ]);
  // -----------------------------

  useEffect(() => {
    if (paymentMethod === 'CASH_ON_DELIVERY' && previewData?.codAvailability?.available === false) {
      setValue('payment_method', 'STRIPE', { shouldDirty: true, shouldValidate: true });
    }
  }, [paymentMethod, previewData?.codAvailability?.available, setValue]);

  const onSubmit: SubmitHandler<CheckoutFormData> = async (data) => {
    const isStripeMethod = data.payment_method === 'STRIPE';

    // Guard: only block if user chose Stripe but it's not loaded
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

      const addressPayload = {
        address_id: data.billing_address_id,
        note: data.note,
        email: data.billing_email,
        first_name: data.billing_first_name,
        last_name: data.billing_last_name,
        phone: data.billing_phone,
        address_line1: data.billing_address_1,
        address_line2: data.billing_address_2,
        city: data.billing_city,
        state: data.billing_state,
        country: data.billing_country,
        postal_code: data.billing_postcode,
      };

      const handleSuccessRedirect = (msg: string, orderCode: string) => {
        toast.success(msg);
        // Optimistically clear the cart in the frontend cache
        queryClient.setQueryData(['cart'], (oldData: { items: { id: string }[] } | undefined) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            items: oldData.items.filter((item) => !cartItemIds.includes(item.id)),
          };
        });
        // Xóa lựa chọn của user
        clearSelection();

        // Kích hoạt re-fetch với Backend sau 2 giây (chờ webhook)
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ['cart'] });
        }, 2000);

        onSetSuccess(orderCode);
        router.push(`/checkout/order-success?order_code=${orderCode}`);
      };

      if (isStripeMethod) {
        // Step 1: Validate the PaymentElement form (required before confirmPayment in deferred mode)
        const submitResult = await elements!.submit();
        if (submitResult.error) {
          toast.error(submitResult.error.message || 'Please complete your payment details.');
          setIsSubmitting(false);
          return;
        }

        // Step 2: Create Payment Intent + Order in Backend
        const response = await paymentApi.createPaymentIntent({
          selected_item_ids: cartItemIds,
          coupon_code: appliedCoupon || undefined,
          ...addressPayload,
        });

        const { client_secret } = response.data.data.payment;
        const { order_code } = response.data.data.order;

        if (!client_secret) {
          // If the amount is 0, it's a free checkout handled by the backend
          if (previewData?.totalAmount === 0 || Number(response.data.data.payment.amount) === 0) {
            handleSuccessRedirect('🎉 Order placed successfully!', order_code);
            return;
          }

          toast.error('Failed to initialize payment. Please try again.');
          setIsSubmitting(false);
          return;
        }

        // Step 3: Confirm Payment with Stripe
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

        handleSuccessRedirect('🎉 Order placed successfully!', order_code);
      } else {
        // COD: create order in backend (no Stripe confirmation needed)
        const response = await paymentApi.createPaymentIntent({
          selected_item_ids: cartItemIds,
          payment_method: 'CASH_ON_DELIVERY',
          coupon_code: appliedCoupon || undefined,
          ...addressPayload,
        });

        const { order_code } = response.data.data.order;
        handleSuccessRedirect('🎉 Order placed! You can pay on delivery.', order_code);
      }
    } catch (error: unknown) {
      // Log the raw error to the browser console for easier debugging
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

      // If cart items are stale (already removed by a previous order), redirect to cart
      if (message.toLowerCase().includes('cart is not valid')) {
        await queryClient.invalidateQueries({ queryKey: ['cart'] });
        toast.error('Your cart has changed. Please review your items and try again.');
        router.push('/cart');
        return;
      }

      toast.error(message);
      setIsSubmitting(false);
    }
  };

  const onError: SubmitErrorHandler<CheckoutFormData> = (formErrors) => {
    console.log('Validation Errors:', formErrors);

    const hasBillingErrors = Object.keys(formErrors).some(
      (key) =>
        key.startsWith('billing_') || key === 'account_password' || key.startsWith('shipping_'),
    );

    if (hasBillingErrors) {
      setTimeout(() => {
        const container = document.querySelector('.billing-form-container');
        if (container) {
          const headerHeight =
            document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
          const elementPosition = container.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = elementPosition - headerHeight - 20;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      }, 50);
    } else {
      const firstErrorKey = Object.keys(formErrors)[0];
      if (firstErrorKey) {
        const errorElements = document.getElementsByName(firstErrorKey);
        const errorElement = errorElements[0];
        if (errorElement) {
          const headerHeight =
            document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
          const elementPosition = errorElement.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = elementPosition - headerHeight - 100;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
      {/* Left Column: Form Details */}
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

          <CouponLoginToggles onApplyCoupon={(code) => setAppliedCoupon(code)} />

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
            <ShippingOptions register={register} />
          </div>

          <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
            <PaymentSection
              selectedMethod={paymentMethod}
              codAvailable={previewData?.codAvailability?.available ?? true}
              codUnavailableReason={previewData?.codAvailability?.reason}
              onSelect={(val) => setValue('payment_method', val as 'STRIPE' | 'CASH_ON_DELIVERY')}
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

          <button
            type="submit"
            disabled={isSubmitting || (paymentMethod === 'STRIPE' && !stripe) || !confirmOrder}
            className={`w-full bg-primary-400 text-white pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:py-5 rounded-none font-semibold text-lg md:text-xl hover:bg-primary-500 transition-all duration-500 ease-out disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:md:translate-y-2 active:md:scale-[0.98] uppercase tracking-[0.2em] flex items-center justify-between px-6 md:px-10 overflow-hidden group shadow-[0_-8px_30px_-15px_rgba(0,0,0,0.3)] md:shadow-xl hover:md:shadow-primary-500/20 z-50 ${
              isStickyVisible
                ? 'fixed left-0 right-0 bottom-0 translate-y-0'
                : 'fixed left-0 right-0 bottom-0 translate-y-[150%] md:translate-y-0'
            } md:static md:mt-6`}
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
                <div className="h-px w-12 bg-white/20 group-hover:w-16 transition-all duration-500" />
                <span className="relative z-10 font-black text-xl md:text-2xl group-hover:scale-110 transition-transform duration-500">
                  £{(previewData?.totalAmount ?? getSelectedTotalPrice()).toFixed(2)}
                </span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Full-page Loading Overlay for Payment Confirmation */}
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
      {/* Right Column: Order Summary & Review */}
      <div className="lg:col-span-5 relative">
        <div className="sticky top-10 space-y-6">
          <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
            <OrderReview previewData={previewData} isPreviewLoading={isPreviewLoading} />
          </div>

          {/* Spacer on mobile so the fixed button doesn't hide the bottom content */}
          <div className="h-24 md:h-0" />
        </div>
      </div>
    </div>
  );
}

export default function CheckOutView() {
  const { items, getSelectedTotalPrice } = useCart();
  const [mounted, setMounted] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (mounted && !isSuccess) {
      if (items.length === 0) {
        router.push('/cart');
      }
    }
  }, [mounted, items.length, router, isSuccess]);

  if (!mounted || (items.length === 0 && !isSuccess)) return null;

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <CheckoutSteps currentStep={2} />
        </div>

        <Elements
          stripe={stripePromise}
          options={
            stripePromise
              ? {
                  mode: 'payment',
                  amount: Math.round(getSelectedTotalPrice() * 100) || 100,
                  currency: 'gbp',
                  appearance: {
                    theme: 'stripe',
                    variables: { colorPrimary: '#000000' },
                  },
                }
              : undefined
          }
        >
          <CheckoutFormContent
            onSetSuccess={(orderCode) => {
              setIsSuccess(true);
              if (typeof window !== 'undefined') {
                sessionStorage.setItem('order_success', 'true');
                sessionStorage.setItem('order_code', orderCode);
              }
            }}
          />
        </Elements>
      </div>
    </div>
  );
}
