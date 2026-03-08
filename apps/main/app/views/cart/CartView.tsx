'use client';
import { useCart } from '@/app/hooks/useCart';
import { useEffect, useState } from 'react';
import CheckoutSteps from '@/app/checkout/components/CheckoutSteps';
import CartOffers from '@/app/cart/components/CartOffers';
import ShoppingCart from '@/app/cart/components/ShoppingCart';
import CartActions from '@/app/cart/components/CartActions';
import BasketTotals from '@/app/cart/components/BasketTotals';
import EmptyCart from '@/app/cart/components/EmptyCart';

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

      <div className="flex flex-col lg:flex-row gap-10 lg:gap-0">
        {/* Product List Section */}
        <div className="lg:w-[60%] lg:pr-12">
          <ShoppingCart />
          <CartActions />
        </div>

        {/* Vertical Divider */}
        <div className="hidden lg:block w-px bg-zinc-100 self-stretch" />

        {/* Sidebar Section */}
        <div className="lg:w-[40%] lg:pl-12">
          <div className="space-y-4 sticky top-8">
            {/* Upsell Offer */}
            <CartOffers />

            {/* Order Summary */}
            <BasketTotals />
          </div>
        </div>
      </div>
    </div>
  );
}
