'use client';
import BasketTotals from '@/app/(shop)/cart/components/BasketTotals';
import CartSkeleton from '@/app/(shop)/cart/components/CartSkeleton';
import EmptyCart from '@/app/(shop)/cart/components/EmptyCart';
import ShoppingCart from '@/app/(shop)/cart/components/ShoppingCart';
import CheckoutSteps from '@/app/(shop)/checkout/components/CheckoutSteps';
import { useCart } from '@/app/hooks/useCart';
import { useScrollToOffset } from '@/app/hooks/useScrollToOffset';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export default function CartView() {
  const { items, isLoading } = useCart();
  const { scrollToRef } = useScrollToOffset();
  const cartSectionRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isAtTop, setIsAtTop] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsAtTop(window.scrollY < 120);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleScrollToCart = () => {
    scrollToRef(cartSectionRef, { offset: 20 });
  };

  if (!mounted || isLoading) {
    return <CartSkeleton />;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {items.length === 0 ? (
        <motion.div
          key="empty-cart"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: 'easeOut' }}
        >
          <EmptyCart />
        </motion.div>
      ) : (
        <motion.div
          key="populated-cart"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: 'easeOut' }}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
        >
          <div className="mb-12">
            <CheckoutSteps currentStep={1} />
          </div>

          <button
            type="button"
            aria-label="Scroll to basket"
            title="Scroll to basket"
            onClick={handleScrollToCart}
            className={cn(
              'group fixed right-6 bottom-6 z-40 hidden h-12 w-12 items-center justify-center rounded-full border border-primary-400 bg-primary-400 text-white shadow-[0_14px_35px_-18px_rgba(244,114,182,0.7)] transition-all duration-300 before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-primary-400/30 before:blur-md before:transition-all before:duration-300 hover:translate-y-1 hover:border-primary-500 hover:bg-primary-500 hover:shadow-[0_18px_40px_-16px_rgba(244,114,182,0.85)] hover:before:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-200 focus-visible:ring-offset-2 active:scale-95 lg:inline-flex',
              isAtTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
            )}
          >
            <ArrowDown
              size={18}
              strokeWidth={2.5}
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-y-0.5"
            />
          </button>

          <div
            ref={cartSectionRef}
            className="flex flex-col lg:flex-row gap-6 lg:gap-8 lg:items-stretch lg:h-170"
          >
            {/* Product List Section */}
            <div className="lg:w-2/3 flex flex-col h-full ">
              <ShoppingCart />
            </div>

            {/* Sidebar Section */}
            <div className="lg:w-1/3 flex flex-col h-full">
              <BasketTotals />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
