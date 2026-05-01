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
import { useState } from 'react';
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
        // If amount is 0 — unlikely for retry, but handle gracefully
        if (Number(response.data.data.payment.amount) === 0) {
          toast.success('🎉 Order confirmed successfully!');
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
        toast.success('🎉 Payment successful!');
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

      toast.success('🎉 Order confirmed for Cash on Delivery!');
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
    <div className="space-y-6">
      {/* Payment Method Selection */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-primary-400 flex items-center gap-2">
          <CreditCard size={14} /> Select Payment Method
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPaymentMethod('STRIPE')}
            className={cn(
              'p-4 rounded-2xl border-2 transition-all cursor-pointer text-left',
              paymentMethod === 'STRIPE'
                ? 'border-primary-400 bg-primary-50/50'
                : 'border-zinc-100 bg-white hover:border-zinc-200',
            )}
          >
            <CreditCard
              size={20}
              className={cn(
                'mb-2',
                paymentMethod === 'STRIPE' ? 'text-primary-400' : 'text-zinc-400',
              )}
            />
            <div className="text-sm font-semibold text-zinc-900">Card or Wallet Payment</div>
            <div className="text-[10px] text-zinc-400 font-medium mt-0.5">
              Pay with card, Apple Pay or Google Pay
            </div>
          </button>
          <button
            type="button"
            onClick={() => setPaymentMethod('COD')}
            className={cn(
              'p-4 rounded-2xl border-2 transition-all cursor-pointer text-left',
              paymentMethod === 'COD'
                ? 'border-primary-400 bg-primary-50/50'
                : 'border-zinc-100 bg-white hover:border-zinc-200',
            )}
          >
            <Package
              size={20}
              className={cn('mb-2', paymentMethod === 'COD' ? 'text-primary-400' : 'text-zinc-400')}
            />
            <div className="text-sm font-semibold text-zinc-900">Cash on Delivery</div>
            <div className="text-[10px] text-zinc-400 font-medium mt-0.5">Pay when you receive</div>
          </button>
        </div>
      </div>

      {/* Stripe Payment Form */}
      {paymentMethod === 'STRIPE' && (
        <div className="bg-zinc-50/50 rounded-2xl p-5 border border-zinc-100 animate-in fade-in slide-in-from-top-2 duration-300">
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
        <div className="bg-amber-50/50 rounded-2xl p-5 border border-amber-100 animate-in fade-in slide-in-from-top-2 duration-300">
          <p className="text-sm text-amber-800 font-medium">
            You will pay <strong>£{formatPrice(totalAmount)}</strong> in cash when the order is
            delivered to your address.
          </p>
        </div>
      )}

      {/* Security Notice */}
      <div className="flex items-center gap-2 text-[10px] text-zinc-400 font-medium">
        <Shield size={12} />
        <span>All payments are encrypted and secure</span>
      </div>

      {/* Submit Button */}
      <button
        type="button"
        onClick={paymentMethod === 'STRIPE' ? handleRetryPayment : handleRetryCOD}
        disabled={isSubmitting || (paymentMethod === 'STRIPE' && !stripe)}
        className="w-full bg-primary-400 text-white py-4 rounded-xl font-semibold text-sm uppercase tracking-[0.15em] hover:bg-primary-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-3 shadow-lg shadow-primary-400/10"
      >
        {isSubmitting ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Processing Payment...
          </>
        ) : (
          <>
            <RefreshCw size={18} />
            Complete Payment — £{formatPrice(totalAmount)}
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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Back Button */}
        <button
          onClick={() => router.push('/profile/orders')}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-900 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span className="font-medium">Back to Orders</span>
        </button>

        {/* Header */}
        <div className="mb-8 space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-500">
              <RefreshCw size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-primary-400 tracking-tight">
                Complete Payment
              </h1>
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                Order {order.order_code} • Retry your payment
              </p>
            </div>
          </div>
        </div>

        {/* Order Summary Card */}
        <div className="bg-white rounded-2xl border border-zinc-100 p-5 mb-6 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-primary-400 flex items-center gap-2">
            <Package size={14} /> Order Summary
          </h3>

          {/* Items Preview */}
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-zinc-50 border border-zinc-100 shrink-0">
                  {item.image_url ? (
                    <Image src={item.image_url} alt={item.name} fill className="object-cover p-1" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package size={16} className="text-zinc-200" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/product/${item.product?.slug}`}
                    className="text-sm font-semibold text-zinc-900 truncate hover:text-primary-400 cursor-pointer transition-all duration-300"
                  >
                    {item.name}
                  </Link>
                  <div className="text-[10px] text-zinc-400 font-medium">
                    Qty: {item.quantity} • £{formatPrice(Number(item.unit_price))}
                  </div>
                </div>
                <div className="text-sm font-semibold text-zinc-900">
                  £{formatPrice(Number(item.total_price))}
                </div>
              </div>
            ))}
          </div>

          {/* Price Breakdown */}
          <div className="border-t border-zinc-50 pt-4 space-y-2">
            <div className="flex justify-between text-xs text-zinc-500 font-medium">
              <span>Subtotal</span>
              <span>£{formatPrice(Number(order.subtotal))}</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-500 font-medium">
              <span>Shipping</span>
              <span>£{formatPrice(Number(order.shipping_fee))}</span>
            </div>
            {Number(order.discount_amount) > 0 && (
              <div className="flex justify-between text-xs text-green-600 font-medium">
                <span>Discount</span>
                <span>-£{formatPrice(Number(order.discount_amount))}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-zinc-50">
              <span className="text-sm font-semibold text-zinc-900">Total</span>
              <span className="text-lg font-bold text-primary-400">
                £{formatPrice(totalAmount)}
              </span>
            </div>
          </div>

          {/* Previous Payment Status */}
          {latestPayment && (
            <div className="flex items-center gap-2 pt-2 border-t border-zinc-50">
              <span className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">
                Previous Payment:
              </span>
              <PaymentStatusBadge status={latestPayment.status} />
              <span className="text-xs font-medium text-zinc-500">
                {getPaymentMethodLabel(latestPayment.payment_method)}
              </span>
            </div>
          )}
        </div>

        {/* Payment Form */}
        <div className="bg-white rounded-2xl border border-zinc-100 p-5">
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
