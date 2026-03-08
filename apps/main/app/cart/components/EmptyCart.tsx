'use client';

import { ShoppingCart as ShoppingCartIcon } from 'lucide-react';
import CheckoutSteps from '@/app/checkout/components/CheckoutSteps';
import ContinueShoppingButton from '@/app/cart/components/ContinueShoppingButton';

export default function EmptyCart() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
      <CheckoutSteps currentStep={1} />
      <div className="flex justify-center mb-6 mt-10">
        <div className="p-8 bg-gray-50 rounded-full">
          <ShoppingCartIcon size={64} className="text-gray-300" />
        </div>
      </div>
      <h1 className="text-2xl font-bold text-zinc-900 mb-4 uppercase">Your basket is empty</h1>
      <p className="text-gray-500 mb-8">
        Looks like you haven&apos;t added anything to your basket yet.
      </p>
      <ContinueShoppingButton variant="solid" className="px-8 py-4 !text-[12px] rounded-full" />
    </div>
  );
}
