'use client';

import { useCart } from '@/app/hooks/useCart';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useRouter } from 'next/navigation';
import { useForm, SubmitHandler, SubmitErrorHandler, Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { checkoutSchema, CheckoutFormData } from '@/app/schema/billingform.schema';
import CheckoutSteps from '@/app/(shop)/checkout/components/CheckoutSteps';
import BillingForm from '@/app/components/checkout/BillingForm';
import OrderReview from '@/app/components/checkout/OrderReview';
import PaymentSection from '@/app/components/checkout/PaymentSection';
import ShippingOptions from '@/app/components/checkout/ShippingOptions';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, useStripe, useElements } from '@stripe/react-stripe-js';
import { paymentApi } from '@/app/api/payment.api';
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

function CheckoutFormContent() {
  const stripe = useStripe();
  const elements = useElements();
  const { items, getSelectedTotalPrice, selectedItemIds, clearSelection } = useCart();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isStickyVisible, setIsStickyVisible] = useState(false);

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
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema) as Resolver<CheckoutFormData>,
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      create_account: false,
      ship_to_different: false,
      billing_country: 'GB',
    },
  });

  const shipToDifferent = watch('ship_to_different');
  const paymentMethod = watch('payment_method');

  const onSubmit: SubmitHandler<CheckoutFormData> = async (data) => {
    const isStripeMethod = data.payment_method === 'stripe';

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
          ...addressPayload,
        });

        const { client_secret } = response.data.data.payment;

        if (!client_secret) {
          toast.error('Failed to initialize payment. Please try again.');
          setIsSubmitting(false);
          return;
        }

        // Step 3: Confirm Payment with Stripe
        const result = await stripe!.confirmPayment({
          elements: elements!,
          clientSecret: client_secret!, // guarded above — never null at this point
          confirmParams: {
            return_url: `${window.location.origin}/checkout/order-success`,
          },
          redirect: 'if_required',
        });

        if (result.error) {
          toast.error(result.error.message || 'Payment failed. Please try again.');
          setIsSubmitting(false);
          return;
        }

        toast.success('🎉 Order placed successfully!');

        // Optimistically remove only the purchased items from the UI cache
        const previousCart = queryClient.getQueryData<{ items: { id: string }[] }>(['cart']);
        if (previousCart) {
          queryClient.setQueryData(['cart'], {
            ...previousCart,
            items: previousCart.items.filter((item) => !cartItemIds.includes(item.id)),
          });
        }

        await queryClient.invalidateQueries({ queryKey: ['cart'] });
        clearSelection();
        router.push('/checkout/order-success');
      } else {
        // COD: create order in backend (no Stripe confirmation needed)
        await paymentApi.createPaymentIntent({
          selected_item_ids: cartItemIds,
          payment_method: 'cod',
          ...addressPayload,
        });

        toast.success('🎉 Order placed! You can pay on delivery.');

        // Optimistically remove only the purchased items from the UI cache
        const previousCart = queryClient.getQueryData<{ items: { id: string }[] }>(['cart']);
        if (previousCart) {
          queryClient.setQueryData(['cart'], {
            ...previousCart,
            items: previousCart.items.filter((item) => !cartItemIds.includes(item.id)),
          });
        }

        await queryClient.invalidateQueries({ queryKey: ['cart'] });
        clearSelection();
        router.push('/checkout/order-success');
      }
    } catch (error: unknown) {
      // Log the raw error to the browser console for easier debugging
      console.error('[Checkout] onSubmit error:', error);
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
            <ShippingOptions />
          </div>

          <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
            <PaymentSection
              selectedMethod={paymentMethod}
              onSelect={(val) => setValue('payment_method', val as 'stripe' | 'cod')}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !stripe}
            className={`w-full bg-primary-400 text-white pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:py-5 rounded-none font-semibold text-lg md:text-2xl hover:bg-primary-500 transition-all duration-500 ease-out disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:md:translate-y-2 active:md:scale-[0.98] uppercase tracking-[0.2em] flex items-center justify-between px-6 md:px-10 overflow-hidden group shadow-[0_-8px_30px_-15px_rgba(0,0,0,0.3)] md:shadow-xl hover:md:shadow-primary-500/20 z-50 ${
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
                <span className="relative z-10 group-hover:translate-x-1 transition-transform duration-500">
                  Place Order
                </span>
                <div className="h-px w-12 bg-white/20 group-hover:w-16 transition-all duration-500" />
                <span className="relative z-10 font-black text-xl md:text-2xl group-hover:scale-110 transition-transform duration-500">
                  £{getSelectedTotalPrice().toFixed(2)}
                </span>
              </>
            )}
          </button>
        </form>
      </div>
      {/* Right Column: Order Summary & Review */}
      <div className="lg:col-span-5 relative">
        <div className="sticky top-10 space-y-6">
          <div className="bg-white p-6 md:p-8 border border-zinc-100 shadow-sm">
            <OrderReview />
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
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (mounted && items.length === 0) {
      router.push('/cart');
    }
  }, [mounted, items.length, router]);

  if (!mounted || items.length === 0) return null;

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
          <CheckoutFormContent />
        </Elements>
      </div>
    </div>
  );
}
