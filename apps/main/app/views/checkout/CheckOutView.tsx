'use client';

import CheckoutSteps from '@/app/(shop)/checkout/components/CheckoutSteps';
import { useCart } from '@/app/hooks/useCart';
import { useVatSetting } from '@/app/hooks/useVatSetting';
import { calculateAddedVat, isVatVisible } from '@repo/shared';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import CheckoutFormContent from './CheckoutFormContent';

const stripePublicKey = process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY;
const isValidKey = stripePublicKey?.startsWith('pk_');

if (!isValidKey) {
  console.warn(
    '[Stripe] NEXT_PUBLIC_STRIPE_PUBLIC_KEY is missing or invalid. ' +
      'It must start with "pk_test_" or "pk_live_". Got:',
    stripePublicKey ? `${stripePublicKey.substring(0, 10)}...` : 'undefined',
  );
}

const stripePromise = isValidKey ? loadStripe(stripePublicKey!) : null;

export default function CheckOutView() {
  const { items, getSelectedTotalPrice } = useCart();
  const { data: vatSetting } = useVatSetting();
  const [mounted, setMounted] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (mounted && !isSuccess && items.length === 0) {
      router.push('/cart');
    }
  }, [mounted, items.length, router, isSuccess]);

  if (!mounted || (items.length === 0 && !isSuccess)) return null;

  const selectedSubtotal = getSelectedTotalPrice();
  const estimatedVatAmount = isVatVisible(vatSetting)
    ? calculateAddedVat(selectedSubtotal, vatSetting?.vat_rate)
    : 0;
  const estimatedPaymentAmount = selectedSubtotal + estimatedVatAmount;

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
                  amount: Math.round(estimatedPaymentAmount * 100) || 100,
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
