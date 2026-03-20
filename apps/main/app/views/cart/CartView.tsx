'use client';
import { useCart } from '@/app/hooks/useCart';
import { useEffect, useState } from 'react';
import CheckoutSteps from '@/app/(shop)/checkout/components/CheckoutSteps';
import ShoppingCart from '@/app/(shop)/cart/components/ShoppingCart';
import BasketTotals from '@/app/(shop)/cart/components/BasketTotals';
import EmptyCart from '@/app/(shop)/cart/components/EmptyCart';

export default function CartView() {
  const { items } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (items.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-12">
        <CheckoutSteps currentStep={1} />
      </div>

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 lg:items-stretch lg:h-[640px]">
        {/* Product List Section */}
        <div className="lg:w-[70%] flex flex-col h-full">
          <ShoppingCart />
        </div>

        {/* Sidebar Section */}
        <div className="lg:w-[30%] flex flex-col h-full">
          <BasketTotals />
        </div>
      </div>
    </div>
  );
}
