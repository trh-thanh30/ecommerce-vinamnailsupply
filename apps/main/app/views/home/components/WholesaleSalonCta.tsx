'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { ArrowRight, BadgePoundSterling, Check } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useState } from 'react';

const FormWholesale = dynamic(() => import('@/app/components/wholesale/FormWholesale'), {
  ssr: false,
});

export default function WholesaleSalonCta() {
  const [showWholesaleModal, setShowWholesaleModal] = useState(false);
  const user = useAuthStore((state) => state.user);

  if (user?.customer_tier === 'WHOLESALE') {
    return null;
  }

  return (
    <section
      aria-labelledby="wholesale-salon-heading"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
    >
      <div className="grid overflow-hidden rounded-sm border border-primary-100 bg-primary-50/40 shadow-sm lg:grid-cols-[0.9fr_1.1fr]">
        <div className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:px-12 lg:py-14">
          <div className="mb-5 inline-flex w-fit items-center gap-2 text-sm font-medium uppercase  text-primary-500">
            <BadgePoundSterling className="size-4 font-medium" aria-hidden="true" />
            Made for your working day
          </div>

          <h2
            id="wholesale-salon-heading"
            className="max-w-xl text-2xl md:text-3xl font-medium  text-zinc-900"
          >
            Your craft. Your business. Your salon account.
          </h2>

          <p className="mt-5 max-w-xl font-medium leading-1 text-gray-500 sm:text-sm sm:leading-7">
            Buying for your salon? Apply for Salon pricing and make Vietnam Nail Supply UK part of
            your next restock.
          </p>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-zinc-600">
            <span className="inline-flex items-center gap-2">
              <Check className="size-3.5 text-primary-500" aria-hidden="true" />
              Professional pricing
            </span>
            <span className="inline-flex items-center gap-2">
              <Check className="size-3.5 text-primary-500" aria-hidden="true" />
              Simple online application
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowWholesaleModal(true)}
            className="mt-7 inline-flex h-11 w-fit cursor-pointer items-center justify-center gap-3 bg-primary-400 px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 active:scale-[0.98] sm:text-[11px]"
          >
            Register for Salon price
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative min-h-64 overflow-hidden sm:min-h-80 lg:min-h-full">
          <Image
            src="/home/wholesale-salon.webp"
            alt="Modern professional nail salon interior"
            fill
            sizes="(max-width: 1023px) 100vw, 55vw"
            className="object-cover transition-transform duration-700 hover:scale-[1.02]"
          />
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 hidden w-16 bg-linear-to-r from-primary-50/40 to-transparent lg:block"
          />
        </div>
      </div>

      {showWholesaleModal ? (
        <FormWholesale
          user={user}
          showWholesaleModal={showWholesaleModal}
          setShowWholesaleModal={setShowWholesaleModal}
        />
      ) : null}
    </section>
  );
}
