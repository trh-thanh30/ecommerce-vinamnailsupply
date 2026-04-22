import React from 'react';
import ToggleCard from './ToggleCard';
import { PaymentElement, useStripe } from '@stripe/react-stripe-js';
import toast from 'react-hot-toast';

interface PaymentOption {
  id: string;
  title: string;
  description: string;
  icons?: string[];
}

const paymentOptions: PaymentOption[] = [
  {
    id: 'STRIPE',
    title: 'Credit Card or Debit Card',
    description: 'Pay securely using your credit card or Debit Card via Stripe.',
    icons: [
      'https://www.hollywoodnailssupply.co.uk/wp-content/plugins/woocommerce-square/build/images/card-visa.svg',
      'https://www.hollywoodnailssupply.co.uk/wp-content/plugins/woocommerce-square/build/images/card-mastercard.svg',
      'https://www.hollywoodnailssupply.co.uk/wp-content/plugins/woocommerce-square/build/images/card-amex.svg',
    ],
  },
  {
    id: 'CASH_ON_DELIVERY',
    title: 'Cash on Delivery (COD)',
    description: 'Pay with cash upon delivery of your order.',
    icons: [],
  },
];

function StripePaymentField() {
  // useStripe returns null when called outside an Elements provider
  // (i.e., when NEXT_PUBLIC_STRIPE_PUBLIC_KEY is missing/invalid)
  const stripe = useStripe();

  if (!stripe) {
    return (
      <div className="p-6 bg-amber-50 border border-amber-200 animate-in fade-in slide-in-from-top-2 duration-500 space-y-2">
        <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest">
          Payment Configuration Required
        </p>
        <p className="text-xs text-amber-600 font-medium leading-relaxed">
          Please set a valid{' '}
          <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">
            NEXT_PUBLIC_STRIPE_PUBLIC_KEY
          </code>{' '}
          in your <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">.env</code> file to
          enable card payments.
        </p>
      </div>
    );
  }

  return (
    <div className="p-2 bg-zinc-50 border border-zinc-100 animate-in fade-in slide-in-from-top-2 duration-500">
      <PaymentElement
        options={{
          layout: 'accordion',
          business: { name: 'Ecommerce Store' },
        }}
        onLoadError={(event) => {
          console.error('Stripe Payment Element failed to load:', event.error);
          toast.error('Payment form failed to load. Please refresh and try again.');
        }}
      />
    </div>
  );
}

export default function PaymentSection({
  selectedMethod,
  codAvailable = true,
  codUnavailableReason,
  onSelect,
}: {
  selectedMethod: string;
  codAvailable?: boolean;
  codUnavailableReason?: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-1000">
      <div className="flex items-center gap-4 mb-2">
        <h3 className="text-base font-semibold text-primary-400 uppercase tracking-[0.2em] lg:text-2xl">
          Payment Methods
        </h3>
        <div className="h-px grow bg-zinc-100" />
      </div>

      <div className="space-y-4">
        {paymentOptions.map((option) => (
          <React.Fragment key={option.id}>
            <ToggleCard
              id={option.id}
              title={option.title}
              description={option.description}
              icons={option.icons}
              isSelected={selectedMethod === option.id}
              disabled={option.id === 'CASH_ON_DELIVERY' && !codAvailable}
              disabledReason={option.id === 'CASH_ON_DELIVERY' ? codUnavailableReason : undefined}
              onSelect={onSelect}
            />
            {selectedMethod === 'STRIPE' && option.id === 'STRIPE' && <StripePaymentField />}
          </React.Fragment>
        ))}
      </div>

      <div className="p-6 bg-zinc-50/50 rounded-none border border-zinc-100 border-dashed space-y-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest text-center leading-relaxed">
          Your personal data will be used to process your order, support your experience throughout
          this website.
        </p>
        <label className="flex items-center gap-3 group cursor-pointer justify-center">
          <div className="relative flex items-center">
            <input type="checkbox" className="peer sr-only" />
            <div className="h-4 w-4 border border-zinc-200 rounded-none peer-checked:bg-primary-500 peer-checked:border-primary-500 transition-all duration-300" />
            <svg
              className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 top-0.5 left-0.5 transition-opacity duration-300"
              stroke="currentColor"
              strokeWidth="3"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-xs font-semibold text-gray-500 group-hover:text-gray-900 transition-colors uppercase tracking-widest">
            Subscribe to our newsletter
          </span>
        </label>
      </div>
    </div>
  );
}
