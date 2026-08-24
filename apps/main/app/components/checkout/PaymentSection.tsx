import { PAYMENT_CARD_ICONS, type PaymentMethodIcon } from '@/app/constants/icons';
import { PAYMENT_DISABLED } from '@/lib/payment-config';
import { toast } from '@repo/shared';
import { ExpressCheckoutElement, PaymentElement, useStripe } from '@stripe/react-stripe-js';
import React, { useEffect, useState } from 'react';
import ToggleCard from './ToggleCard';

type StripeWalletAvailability = {
  applePay: boolean;
  googlePay: boolean;
};

function formatWalletAvailability(value: StripeWalletAvailability | null) {
  if (!value) return 'Pending';
  return `Apple Pay: ${value.applePay ? 'available' : 'unavailable'} · Google Pay: ${
    value.googlePay ? 'available' : 'unavailable'
  }`;
}

interface PaymentOption {
  id: string;
  title: string;
  description: string;
  icons?: PaymentMethodIcon[];
}

const paymentOptions: PaymentOption[] = [
  {
    id: 'STRIPE',
    title: 'Card, Apple Pay or Google Pay',
    description: 'Pay securely with a card or supported wallet via Stripe.',
    icons: PAYMENT_CARD_ICONS,
  },
  {
    id: 'CASH_ON_DELIVERY',
    title: 'Cash on Delivery (COD)',
    description: 'Pay with cash upon delivery of your order.',
    icons: [],
  },
];

function StripePaymentField({
  expressCheckoutEnabled,
  onExpressConfirm,
}: {
  expressCheckoutEnabled: boolean;
  onExpressConfirm: () => Promise<void>;
}) {
  const stripe = useStripe();
  const [expressCheckoutAvailability, setExpressCheckoutAvailability] = useState<
    'loading' | 'available' | 'unavailable'
  >('loading');
  const [stripeDebugEnabled, setStripeDebugEnabled] = useState(false);
  const [readyWallets, setReadyWallets] = useState<StripeWalletAvailability | null>(null);
  const [changedWallets, setChangedWallets] = useState<StripeWalletAvailability | null>(null);
  const [expressCheckoutLoadError, setExpressCheckoutLoadError] = useState<string | null>(null);
  const [stripeDebugContext, setStripeDebugContext] = useState<{
    secureContext: boolean;
    topLevelContext: boolean;
    userAgent: string;
  } | null>(null);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const debugEnabled = searchParams.get('stripe-debug') === '1';
    setStripeDebugEnabled(debugEnabled);

    if (debugEnabled) {
      setStripeDebugContext({
        secureContext: window.isSecureContext,
        topLevelContext: window.self === window.top,
        userAgent: window.navigator.userAgent,
      });
    }
  }, []);

  if (!stripe) {
    return (
      <div className="p-6 bg-amber-50 border border-amber-200 animate-in fade-in slide-in-from-top-2 duration-500 space-y-2">
        <p className="text-[10px] font-medium text-amber-700 uppercase tracking-widest">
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
    <div className="space-y-4 bg-zinc-50 p-2 border border-zinc-100 animate-in fade-in slide-in-from-top-2 duration-500">
      {expressCheckoutEnabled && (
        <div aria-busy={expressCheckoutAvailability === 'loading'}>
          {expressCheckoutAvailability === 'available' && (
            <p className="mb-3 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Express checkout
            </p>
          )}
          <ExpressCheckoutElement
            options={{
              business: { name: 'Vinam Nails Supply' },
              buttonHeight: 50,
              layout: {
                maxColumns: 2,
                maxRows: 1,
                overflow: 'auto',
              },
              paymentMethodOrder: ['apple_pay', 'google_pay'],
              wallets: {
                applePay: 'always',
                googlePay: 'always',
              },
              paymentMethods: {
                applePay: 'always',
                googlePay: 'always',
                amazonPay: 'never',
                klarna: 'never',
                link: 'never',
                paypal: 'never',
              },
            }}
            onReady={({ availablePaymentMethods }) => {
              const availability = {
                applePay: Boolean(availablePaymentMethods?.applePay),
                googlePay: Boolean(availablePaymentMethods?.googlePay),
              };
              setReadyWallets(availability);
              setExpressCheckoutAvailability(
                availability.applePay || availability.googlePay ? 'available' : 'unavailable',
              );
            }}
            onAvailablePaymentMethodsChange={({ paymentMethods }) => {
              const availability = {
                applePay: Boolean(paymentMethods?.applePay?.available),
                googlePay: Boolean(paymentMethods?.googlePay?.available),
              };
              setChangedWallets(availability);
              const hasAvailableWallet = availability.applePay || availability.googlePay;
              setExpressCheckoutAvailability(hasAvailableWallet ? 'available' : 'unavailable');
            }}
            onConfirm={onExpressConfirm}
            onLoadError={(event) => {
              console.error('Stripe Express Checkout Element failed to load:', event.error);
              setExpressCheckoutLoadError(event.error.message ?? 'Express Checkout failed to load');
              setExpressCheckoutAvailability('unavailable');
            }}
          />
          {expressCheckoutAvailability === 'available' && (
            <div className="mt-3 flex items-center gap-3" aria-hidden="true">
              <div className="h-px flex-1 bg-zinc-200" />
              <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                Or pay by card
              </span>
              <div className="h-px flex-1 bg-zinc-200" />
            </div>
          )}
          {stripeDebugEnabled && (
            <div
              data-testid="stripe-wallet-diagnostics"
              className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"
            >
              <p className="font-semibold">Stripe wallet diagnostics</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                <dt className="font-medium">Element state</dt>
                <dd>{expressCheckoutAvailability}</dd>
                <dt className="font-medium">Ready event</dt>
                <dd>{formatWalletAvailability(readyWallets)}</dd>
                <dt className="font-medium">Availability change</dt>
                <dd>{formatWalletAvailability(changedWallets)}</dd>
                <dt className="font-medium">Secure context</dt>
                <dd>{stripeDebugContext?.secureContext ? 'Yes' : 'No'}</dd>
                <dt className="font-medium">Top-level page</dt>
                <dd>{stripeDebugContext?.topLevelContext ? 'Yes' : 'No'}</dd>
                <dt className="font-medium">Mode</dt>
                <dd>Payment · GBP · card</dd>
                {expressCheckoutLoadError && (
                  <>
                    <dt className="font-medium text-red-700">Load error</dt>
                    <dd className="text-red-700">{expressCheckoutLoadError}</dd>
                  </>
                )}
              </dl>
              <p className="mt-2 break-all text-[10px] text-amber-800">
                Browser: {stripeDebugContext?.userAgent ?? 'Pending'}
              </p>
            </div>
          )}
        </div>
      )}

      <div>
        <PaymentElement
          options={{
            layout: 'accordion',
            business: { name: 'Vinam Nails Supply' },
            wallets: {
              applePay: 'never',
              googlePay: 'never',
            },
          }}
          onLoadError={(event) => {
            console.error('Stripe Payment Element failed to load:', event.error);
            toast.error('Payment form failed to load. Please refresh and try again.');
          }}
        />
      </div>
    </div>
  );
}

export default function PaymentSection({
  selectedMethod,
  onSelect,
  error,
  codDisabled,
  codDisabledReason,
  codPostcodePatterns,
  codPostcodesLoading,
  expressCheckoutEnabled,
  onExpressConfirm,
}: {
  selectedMethod?: string;
  onSelect: (id: string) => void;
  error?: string;
  codDisabled: boolean;
  codDisabledReason?: string;
  codPostcodePatterns: string[];
  codPostcodesLoading: boolean;
  expressCheckoutEnabled: boolean;
  onExpressConfirm: () => Promise<void>;
}) {
  const availablePaymentOptions = PAYMENT_DISABLED ? [] : paymentOptions;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-1000">
      <div className="flex items-center gap-4 mb-2">
        <h3 className="text-base font-medium text-primary-400 uppercase tracking-[0.2em] lg:text-2xl">
          Payment Methods
        </h3>
        <div className="h-px grow bg-zinc-100" />
      </div>

      <div className="space-y-4">
        {PAYMENT_DISABLED ? (
          <div className="border border-amber-200 bg-amber-50 px-5 py-4">
            <p className="text-xs font-medium uppercase tracking-widest text-amber-900">
              Payments are currently disabled.
            </p>
            <p className="mt-2 text-sm text-amber-800">Please contact support to place an order.</p>
          </div>
        ) : (
          availablePaymentOptions.map((option) => (
            <React.Fragment key={option.id}>
              <ToggleCard
                id={option.id}
                title={option.title}
                description={option.description}
                notice={
                  option.id === 'CASH_ON_DELIVERY' ? (
                    <>
                      <span className="block">
                        Only apply for Merseyside (Liverpool area) only.
                      </span>
                      {(codPostcodesLoading || codPostcodePatterns.length > 0) && (
                        <span className="block">
                          Available postcodes:{' '}
                          {codPostcodesLoading ? 'Loading...' : codPostcodePatterns.join(', ')}
                        </span>
                      )}
                    </>
                  ) : undefined
                }
                icons={option.icons}
                isSelected={selectedMethod === option.id}
                disabled={option.id === 'CASH_ON_DELIVERY' && codDisabled}
                disabledReason={option.id === 'CASH_ON_DELIVERY' ? codDisabledReason : undefined}
                onSelect={onSelect}
              />
              {selectedMethod === 'STRIPE' && option.id === 'STRIPE' && (
                <StripePaymentField
                  expressCheckoutEnabled={expressCheckoutEnabled}
                  onExpressConfirm={onExpressConfirm}
                />
              )}
            </React.Fragment>
          ))
        )}
      </div>

      {error && (
        <p aria-live="polite" className="text-xs font-medium text-red-500">
          {error}
        </p>
      )}

      <div className="md:p-6 p-4 bg-zinc-50/50 rounded-none border border-zinc-100 border-dashed space-y-4">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-widest text-center leading-relaxed">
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
          <span className="text-xs text-center font-medium text-gray-500 group-hover:text-gray-900 transition-colors uppercase tracking-widest">
            Subscribe to our newsletter
          </span>
        </label>
      </div>
    </div>
  );
}
