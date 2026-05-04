'use client';

import { paymentApi } from '@/app/api/payment.api';
import {
  getLatestPayment,
  getPaymentMethodLabel,
  PaymentStatusBadge,
} from '@/app/components/orders/paymentMeta';
import { useOrder } from '@/app/hooks/useOrders';
import mapStripeError from '@/lib/constants/stripe-code';
import { cn, formatPrice } from '@/lib/utils';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  Package,
  RefreshCw,
  Shield,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

const stripePublicKey = process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY;
const isValidKey = stripePublicKey?.startsWith('pk_');
const stripePromise = isValidKey ? loadStripe(stripePublicKey!) : null;

function RetryPaymentForm({
  orderId,
  orderCode,
  totalAmount,
}: {
  orderId: string;
  orderCode: string;
  totalAmount: number;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStickyVisible, setIsStickyVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsStickyVisible(window.scrollY > 100);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleRetryPayment = async () => {
    if (!stripe || !elements) {
      toast.error('Payment system is not ready. Please refresh the page.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Step 1: Validate payment element
      const submitResult = await elements.submit();
      if (submitResult.error) {
        toast.error(submitResult.error.message || 'Please complete your payment details.');
        setIsSubmitting(false);
        return;
      }

      // Step 2: Create a new payment intent for the existing order
      const response = await paymentApi.createPaymentIntent({
        order_id: orderId,
        selected_item_ids: [], // Not needed for retry
        payment_method: 'STRIPE',
      });

      const { client_secret } = response.data.data.payment;

      if (!client_secret) {
        // If amount is 0 - unlikely for retry, but handle gracefully
        if (Number(response.data.data.payment.amount) === 0) {
          toast.success('Order confirmed successfully!');
          queryClient.invalidateQueries({ queryKey: ['orders'] });
          queryClient.invalidateQueries({ queryKey: ['order', orderId] });
          router.push(`/checkout/order-success?order_code=${orderCode}`);
          return;
        }

        toast.error('Failed to initialize payment. Please try again.');
        setIsSubmitting(false);
        return;
      }

      // Step 3: Confirm payment with Stripe
      const result = await stripe.confirmPayment({
        elements,
        clientSecret: client_secret,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/order-success?order_code=${orderCode}`,
        },
        redirect: 'if_required',
      });

      if (result.error) {
        toast.error(mapStripeError(result.error.code));
        setIsSubmitting(false);
        return;
      }

      if (result.paymentIntent?.status === 'succeeded') {
        toast.success('Payment successful!');
        queryClient.invalidateQueries({ queryKey: ['orders'] });
        queryClient.invalidateQueries({ queryKey: ['order', orderId] });
        router.push(`/checkout/order-success?order_code=${orderCode}`);
      } else if (result.paymentIntent?.status === 'processing') {
        toast('Payment is processing. We will update your order once confirmed.');
        router.push(`/checkout/order-success?order_code=${orderCode}`);
      } else {
        toast.error('Payment was not completed. Please try again.');
        setIsSubmitting(false);
      }
    } catch (error: unknown) {
      console.error('[RetryPayment] Error:', error);
      const axiosError = error as {
        response?: { data?: { error?: { message?: string }; message?: string } };
        message?: string;
      };
      const message =
        axiosError.response?.data?.error?.message ||
        axiosError.response?.data?.message ||
        axiosError.message ||
        'Something went wrong. Please try again.';
      toast.error(message);
      setIsSubmitting(false);
    }
  };

  const handleRetryCOD = async () => {
    setIsSubmitting(true);
    try {
      await paymentApi.createPaymentIntent({
        order_id: orderId,
        selected_item_ids: [],
        payment_method: 'CASH_ON_DELIVERY',
      });

      toast.success('Order confirmed for Cash on Delivery!');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      router.push(`/checkout/order-success?order_code=${orderCode}`);
    } catch (error: unknown) {
      console.error('[RetryPayment COD] Error:', error);
      const axiosError = error as {
        response?: { data?: { error?: { message?: string }; message?: string } };
        message?: string;
      };
      const message =
        axiosError.response?.data?.error?.message ||
        axiosError.response?.data?.message ||
        axiosError.message ||
        'Something went wrong. Please try again.';
      toast.error(message);
      setIsSubmitting(false);
    }
  };

  const [paymentMethod, setPaymentMethod] = useState<'STRIPE' | 'COD'>('STRIPE');

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Payment Method Selection */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-primary-400 sm:text-xs sm:tracking-[0.14em]">
          <CreditCard size={14} /> Select Payment Method
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setPaymentMethod('STRIPE')}
            className={cn(
              'group min-w-0 rounded-2xl border p-3 text-left transition-all duration-500 cursor-pointer sm:p-4',
              paymentMethod === 'STRIPE'
                ? 'border-primary-500 bg-white shadow-sm shadow-primary-500/10'
                : 'border-zinc-100 bg-white text-zinc-600 hover:border-primary-500',
            )}
          >
            <CreditCard
              size={20}
              className={cn(
                'mb-2 transition-all duration-500',
                paymentMethod === 'STRIPE'
                  ? 'scale-110 text-primary-500'
                  : 'text-zinc-400 group-hover:text-gray-900',
              )}
            />
            <div
              className={cn(
                'text-sm font-semibold leading-snug transition-colors duration-300',
                paymentMethod === 'STRIPE'
                  ? 'text-primary-500'
                  : 'text-zinc-500 group-hover:text-gray-900',
              )}
            >
              Card or Wallet Payment
            </div>
            <div
              className={cn(
                'mt-0.5 text-[10px] font-medium leading-4 transition-colors duration-500',
                paymentMethod === 'STRIPE'
                  ? 'text-zinc-500'
                  : 'text-zinc-400 group-hover:text-zinc-500',
              )}
            >
              Pay with card, Apple Pay or Google Pay
            </div>
          </button>
          <button
            type="button"
            onClick={() => setPaymentMethod('COD')}
            className={cn(
              'group min-w-0 rounded-2xl border p-3 text-left transition-all duration-500 cursor-pointer sm:p-4',
              paymentMethod === 'COD'
                ? 'border-primary-500 bg-white shadow-sm shadow-primary-500/10'
                : 'border-zinc-100 bg-white text-zinc-600 hover:border-primary-500',
            )}
          >
            <Package
              size={20}
              className={cn(
                'mb-2 transition-all duration-500',
                paymentMethod === 'COD'
                  ? 'scale-110 text-primary-500'
                  : 'text-zinc-400 group-hover:text-gray-900',
              )}
            />
            <div
              className={cn(
                'text-sm font-semibold leading-snug transition-colors duration-300',
                paymentMethod === 'COD'
                  ? 'text-primary-500'
                  : 'text-zinc-500 group-hover:text-gray-900',
              )}
            >
              Cash on Delivery
            </div>
            <div
              className={cn(
                'mt-0.5 text-[10px] font-medium leading-4 transition-colors duration-500',
                paymentMethod === 'COD'
                  ? 'text-zinc-500'
                  : 'text-zinc-400 group-hover:text-zinc-500',
              )}
            >
              Pay when you receive
            </div>
          </button>
        </div>
      </div>

      {/* Stripe Payment Form */}
      {paymentMethod === 'STRIPE' && (
        <div className="rounded-2xl border border-zinc-100 bg-zinc-50/50 p-3 animate-in fade-in slide-in-from-top-2 duration-300 sm:p-5">
          <PaymentElement
            options={{
              layout: 'tabs',
              wallets: {
                applePay: 'auto',
                googlePay: 'auto',
              },
            }}
          />
        </div>
      )}

      {/* COD Info */}
      {paymentMethod === 'COD' && (
        <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 animate-in fade-in slide-in-from-top-2 duration-300 sm:p-5">
          <p className="text-sm text-amber-800 font-medium">
            You will pay <strong>£{formatPrice(totalAmount)}</strong> in cash when the order is
            delivered to your address.
          </p>
        </div>
      )}

      {/* Security Notice */}
      <div className="flex items-start gap-2 text-[10px] font-medium leading-4 text-zinc-400">
        <Shield size={12} />
        <span>All payments are encrypted and secure</span>
      </div>

      {/* Submit Button */}
      <button
        type="button"
        onClick={paymentMethod === 'STRIPE' ? handleRetryPayment : handleRetryCOD}
        disabled={isSubmitting || (paymentMethod === 'STRIPE' && !stripe)}
        className={cn(
          'group relative flex w-full cursor-pointer items-center justify-between overflow-hidden bg-primary-400 text-white shadow-xl transition-all duration-500 ease-out hover:bg-primary-500 active:scale-[0.98] active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 z-50',
          'px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.12em] sm:px-10 sm:py-5 sm:text-sm sm:tracking-[0.15em]',
          // Mobile sticky behavior
          isStickyVisible
            ? 'fixed bottom-0 left-0 right-0 rounded-none border-t border-white/10 shadow-[0_-8px_30px_-15px_rgba(0,0,0,0.3)] translate-y-0 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4'
            : 'static mt-4 rounded-xl shadow-primary-400/20 hover:shadow-primary-500/30',
          !isStickyVisible && 'fixed bottom-0 left-0 right-0 translate-y-[150%]',
          // Reset for Desktop (md and up)
          'md:static md:mt-8 md:translate-y-0 md:rounded-xl md:shadow-primary-400/20 md:hover:shadow-primary-500/30 md:p-5',
        )}
      >
        {isSubmitting ? (
          <div className="flex w-full items-center justify-center gap-3">
            <div className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            <span className="animate-pulse">Processing...</span>
          </div>
        ) : (
          <>
            <span className="relative z-10 flex items-center gap-2 transition-transform duration-500 group-hover:translate-x-1">
              <RefreshCw
                size={18}
                className="shrink-0 transition-transform duration-700 group-hover:rotate-180"
              />
              Complete Payment
            </span>
            <div className="h-px w-8 bg-white/20 transition-all duration-500 group-hover:w-12 sm:w-12 sm:group-hover:w-16" />
            <span className="relative z-10 text-lg font-black transition-transform duration-500 group-hover:scale-110 sm:text-2xl">
              £{formatPrice(totalAmount)}
            </span>
          </>
        )}
      </button>

      {/* Full-page Loading Overlay */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-md z-[9999] flex flex-col items-center justify-center animate-in fade-in duration-500">
          <div className="relative w-24 h-24 mb-8">
            <div className="absolute inset-0 border-4 border-zinc-100 rounded-full" />
            <div className="absolute inset-0 border-4 border-primary-500 rounded-full border-t-transparent animate-spin" />
          </div>
          <h3 className="text-2xl font-semibold tracking-tight text-primary-400 mb-2">
            Processing Payment
          </h3>
          <p className="text-zinc-500 animate-pulse text-xs">
            Please do not refresh the page or close the window...
          </p>
        </div>
      )}
    </div>
  );
}

export default function RetryPaymentView() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.orderId as string;
  const { data: order, isLoading } = useOrder(orderId);
  const latestPayment = order ? getLatestPayment(order) : undefined;

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-20 space-y-4">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
        <p className="text-zinc-500 text-sm font-medium animate-pulse">Loading order details...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-20 space-y-4">
        <AlertCircle className="w-12 h-12 text-red-400" />
        <h2 className="text-lg font-semibold text-zinc-900">Order Not Found</h2>
        <p className="text-sm text-zinc-500">
          The order you&apos;re looking for doesn&apos;t exist.
        </p>
        <button
          onClick={() => router.push('/profile/orders')}
          className="px-6 py-3 bg-primary-400 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-primary-500 transition-all"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  if (order.status !== 'PENDING') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-20 space-y-4">
        <CheckCircle2 className="w-12 h-12 text-green-400" />
        <h2 className="text-lg font-semibold text-zinc-900">Payment Already Processed</h2>
        <p className="text-sm text-zinc-500">
          This order is <strong>{order.status.toLowerCase()}</strong> and does not require payment.
        </p>
        <button
          onClick={() => router.push('/profile/orders')}
          className="px-6 py-3 bg-primary-400 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-primary-500 transition-all"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  const totalAmount = Number(order.total_amount);

  return (
    <div className="bg-white min-h-screen">
      <div className="mx-auto max-w-4xl px-3 py-6 sm:px-6 sm:py-12">
        {/* Back Button */}
        <button
          onClick={() => router.push('/profile/orders')}
          className="group mb-6 flex items-center gap-2 text-sm text-zinc-400 transition-all hover:text-primary-500 cursor-pointer sm:mb-8"
        >
          <ArrowLeft
            size={16}
            className="transition-transform duration-300 group-hover:-translate-x-1"
          />
          <span className="font-medium">Back to Orders</span>
        </button>

        {/* Header */}
        <div className="mb-6 space-y-2 sm:mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-400 sm:h-12 sm:w-12 sm:rounded-2xl">
              <RefreshCw size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold text-primary-400 tracking-tight">
                Complete Payment
              </h1>
              <p className="mt-0.5 truncate text-xs font-medium text-zinc-400">
                Order {order.order_code} • Retry your payment
              </p>
            </div>
          </div>
        </div>

        {/* Order Summary Card */}
        <div className="mb-5 space-y-4 rounded-2xl border border-zinc-100 bg-white p-3 sm:mb-6 sm:p-5">
          <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-primary-400 sm:text-xs sm:tracking-[0.14em]">
            <Package size={14} /> Order Summary
          </h3>

          {/* Items Preview */}
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex min-w-0 items-center gap-3">
                <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-zinc-50 border border-zinc-100 shrink-0">
                  {item.image_url ? (
                    <Image src={item.image_url} alt={item.name} fill className="object-cover p-1" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package size={16} className="text-zinc-200" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/product/${item.product?.slug}`}
                    className="block truncate text-sm font-semibold text-zinc-900 transition-all duration-300 hover:text-primary-400 cursor-pointer"
                  >
                    {item.name}
                  </Link>
                  <div className="truncate text-[10px] font-medium text-zinc-400">
                    Qty: {item.quantity} • £{formatPrice(Number(item.unit_price))}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-primary-400 sm:hidden">
                    £{formatPrice(Number(item.total_price))}
                  </div>
                </div>
                <div className="hidden shrink-0 text-sm font-semibold text-zinc-900 sm:block">
                  £{formatPrice(Number(item.total_price))}
                </div>
              </div>
            ))}
          </div>

          {/* Price Breakdown */}
          <div className="border-t border-zinc-50 pt-4 space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs font-medium text-zinc-500">
              <span>Subtotal</span>
              <span>£{formatPrice(Number(order.subtotal))}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs font-medium text-zinc-500">
              <span>Shipping</span>
              <span>£{formatPrice(Number(order.shipping_fee))}</span>
            </div>
            {Number(order.discount_amount) > 0 && (
              <div className="flex items-center justify-between gap-3 text-xs font-medium text-green-600">
                <span>Discount</span>
                <span>-£{formatPrice(Number(order.discount_amount))}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 border-t border-zinc-50 pt-2">
              <span className="text-sm font-semibold text-primary-400">Total</span>
              <span className="shrink-0 text-lg font-semibold text-primary-400">
                £{formatPrice(totalAmount)}
              </span>
            </div>
          </div>

          {/* Previous Payment Status */}
          {latestPayment && (
            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-50 pt-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Previous Payment:
              </span>
              <PaymentStatusBadge status={latestPayment.status} />
              <span className="min-w-0 truncate text-xs font-medium text-zinc-500">
                {getPaymentMethodLabel(latestPayment.payment_method)}
              </span>
            </div>
          )}
        </div>

        {/* Payment Form */}
        <div className="rounded-2xl border border-zinc-100 bg-white p-3 sm:p-5">
          <Elements
            stripe={stripePromise}
            options={
              stripePromise
                ? {
                    mode: 'payment',
                    amount: Math.round(totalAmount * 100) || 100,
                    currency: 'gbp',
                    appearance: {
                      theme: 'stripe',
                      variables: { colorPrimary: '#000000' },
                    },
                  }
                : undefined
            }
          >
            <RetryPaymentForm
              orderId={orderId}
              orderCode={order.order_code}
              totalAmount={totalAmount}
            />
          </Elements>
        </div>
      </div>
    </div>
  );
}
