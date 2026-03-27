'use client';

import { ShoppingCart as ShoppingCartIcon } from 'lucide-react';
import CheckoutSteps from '@/app/(shop)/checkout/components/CheckoutSteps';
import ContinueShoppingButton from '@/app/(shop)/cart/components/ContinueShoppingButton';

export default function EmptyCart() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
      <CheckoutSteps currentStep={1} />
      <div className="flex justify-center mb-8 mt-16">
        <div className="p-10 bg-primary-50 rounded-full shadow-sm shadow-primary-100">
          <ShoppingCartIcon size={72} className="text-primary-400" strokeWidth={1.5} />
        </div>
      </div>
      <h1 className="text-3xl font-semibold text-primary-500 mb-4 uppercase tracking-tight">
        Your basket is empty
      </h1>
      <p className="text-zinc-500 mb-10 text-base">
        Looks like you haven&apos;t added anything to your basket yet.
      </p>
      <div className="flex justify-center">
        <ContinueShoppingButton
          variant="solid"
          className="px-10 py-4 text-sm rounded-full shadow-md hover:shadow-lg hover:-translate-y-0.5"
        />
      </div>
    </div>
  );
}
