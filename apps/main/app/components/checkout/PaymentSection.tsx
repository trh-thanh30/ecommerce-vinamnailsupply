import { PAYMENT_CARD_ICONS, type PaymentMethodIcon } from '@/app/constants/icons';
import { PAYMENT_DISABLED } from '@/lib/payment-config';
import { toast } from '@repo/shared';
import { ExpressCheckoutElement, PaymentElement, useStripe } from '@stripe/react-stripe-js';
import { MapPin } from 'lucide-react';
import React, { useLayoutEffect, useRef, useState } from 'react';
import ToggleCard from './ToggleCard';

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
    <div className="space-y-4  p-2 border bg-gray-50 border-zinc-100 animate-in fade-in slide-in-from-top-2 duration-500">
      {expressCheckoutEnabled && (
        <div aria-busy={expressCheckoutAvailability === 'loading'}>
          {expressCheckoutAvailability === 'available' && (
            <p className="mb-3 text-center text-sm font-medium text-gray-500">Express checkout</p>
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
              buttonTheme: {
                applePay: 'white-outline',
                googlePay: 'white',
              },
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
              setExpressCheckoutAvailability(
                availability.applePay || availability.googlePay ? 'available' : 'unavailable',
              );
            }}
            onAvailablePaymentMethodsChange={({ paymentMethods }) => {
              const availability = {
                applePay: Boolean(paymentMethods?.applePay?.available),
                googlePay: Boolean(paymentMethods?.googlePay?.available),
              };
              const hasAvailableWallet = availability.applePay || availability.googlePay;
              setExpressCheckoutAvailability(hasAvailableWallet ? 'available' : 'unavailable');
            }}
            onConfirm={onExpressConfirm}
            onLoadError={(event) => {
              console.error('Stripe Express Checkout Element failed to load:', event.error);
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
  const codOptionRef = useRef<HTMLDivElement>(null);
  const codViewportTopRef = useRef<number | null>(null);

  const handlePaymentMethodSelect = (id: string) => {
    if (selectedMethod === 'STRIPE' && id === 'CASH_ON_DELIVERY') {
      codViewportTopRef.current = codOptionRef.current?.getBoundingClientRect().top ?? null;
    }

    onSelect(id);
  };

  useLayoutEffect(() => {
    if (selectedMethod !== 'CASH_ON_DELIVERY' || codViewportTopRef.current === null) return;

    const previousTop = codViewportTopRef.current;
    const currentTop = codOptionRef.current?.getBoundingClientRect().top;
    codViewportTopRef.current = null;

    if (currentTop === undefined) return;

    const scrollDelta = currentTop - previousTop;
    if (Math.abs(scrollDelta) < 1) return;

    window.scrollBy({
      top: scrollDelta,
      left: 0,
      behavior: 'auto',
    });
  }, [selectedMethod]);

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
              <div ref={option.id === 'CASH_ON_DELIVERY' ? codOptionRef : undefined}>
                <ToggleCard
                  id={option.id}
                  title={option.title}
                  description={option.description}
                  notice={
                    option.id === 'CASH_ON_DELIVERY' ? (
                      <div className="flex items-start gap-3">
                        <MapPin
                          aria-hidden="true"
                          className="mt-0.5 h-4 w-4 shrink-0 text-primary-500"
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                              Delivery area
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-zinc-700">
                              Merseyside (Liverpool area) only
                            </p>
                          </div>

                          {(codPostcodesLoading || codPostcodePatterns.length > 0) && (
                            <div className="sm:text-right">
                              <p className="text-[10px] text-zinc-400">Available postcodes</p>
                              <div className="mt-1 flex flex-wrap gap-1 sm:justify-end">
                                {codPostcodesLoading ? (
                                  <span className="inline-flex rounded border border-primary-200 bg-white px-2 py-0.5 text-[10px] font-medium text-primary-500">
                                    Loading...
                                  </span>
                                ) : (
                                  codPostcodePatterns.map((postcode) => (
                                    <span
                                      key={postcode}
                                      className="inline-flex rounded border border-primary-200 bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary-500"
                                    >
                                      {postcode}
                                    </span>
                                  ))
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : undefined
                  }
                  icons={option.icons}
                  isSelected={selectedMethod === option.id}
                  disabled={option.id === 'CASH_ON_DELIVERY' && codDisabled}
                  disabledReason={option.id === 'CASH_ON_DELIVERY' ? codDisabledReason : undefined}
                  onSelect={handlePaymentMethodSelect}
                />
              </div>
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
