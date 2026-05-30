'use client';

import AddToBasketButton from '@/app/components/products/AddToBasketButton';
import FallbackImage from '@/app/components/ui/FallbackImage';
import { CURRENCY_SYMBOL } from '@/app/constants/currency';
import { getLowestPricedVariant, getVariantPrice } from '@/app/utils/product-pricing';
import { hasProductVat } from '@/app/utils/product-tax';
import { formatPrice } from '@/lib/utils';
import { type Product } from '@repo/shared';
import React, { useEffect } from 'react';
import QuantitySelector from './QuantitySelector';

interface StickyAddToBasketProps {
  product: Product;
  quantity: number;
  setQuantity: (quantity: number) => void;
  selectedVariant?: {
    id: string;
    quantity: number;
    display_price?: number;
    display_compare_price?: number | null;
    price?: number;
  };
}

export default function StickyAddToBasket({
  product,
  quantity,
  setQuantity,
  selectedVariant,
}: StickyAddToBasketProps) {
  const [isVisible, setIsVisible] = React.useState(false);
  const fallbackVariant = getLowestPricedVariant(product);
  const priceVariant = selectedVariant ?? fallbackVariant;
  const priceNow = priceVariant
    ? getVariantPrice(priceVariant)
    : Number(product.display_price ?? product.sale_price ?? product.base_price);
  const isVariantPrice = !!priceVariant;
  const currency = CURRENCY_SYMBOL;
  const availableQuantity = Math.max(0, priceVariant?.quantity ?? product.quantity ?? 0);
  const isOutOfStock = availableQuantity <= 0;
  const showVatLabel = hasProductVat(product);

  useEffect(() => {
    if (isOutOfStock) return;

    const nextQuantity = Math.min(Math.max(1, quantity), availableQuantity);
    if (nextQuantity !== quantity) {
      setQuantity(nextQuantity);
    }
  }, [availableQuantity, isOutOfStock, quantity, setQuantity]);

  useEffect(() => {
    const sentinel = document.getElementById('top-scroll-sentinel');

    // Fallback in case sentinel is missing (e.g., component used elsewhere)
    if (!sentinel) {
      const handleScroll = () => setIsVisible(window.scrollY > 100);
      window.addEventListener('scroll', handleScroll, { passive: true });
      handleScroll();
      return () => window.removeEventListener('scroll', handleScroll);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        // When the sentinel at top 100px goes out of view (isIntersecting: false),
        // we know the user has scrolled past it, so we SHOW the sticky bar.
        // And we ensure they are scrolling DOWN (scrollY > 0).
        setIsVisible(!entry.isIntersecting && window.scrollY > 0);
      },
      {
        threshold: 0,
        // No margin needed since it's already placed at top 100px
      },
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-lg border-t border-zinc-200 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] transition-all duration-700 cubic-bezier(0.4, 0, 0.2, 1) ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 md:gap-6">
        {/* Left/Top: Product Info */}
        <div className="flex items-center gap-3 w-full md:w-auto md:flex-1 min-w-0">
          <div className="relative w-10 h-10 md:w-16 md:h-16 bg-zinc-50 border border-zinc-100 overflow-hidden shrink-0 shadow-sm">
            <FallbackImage
              src={product.images?.[0]}
              alt={product.name}
              fill
              fallbackVariant="thumbnail"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col flex-1 min-w-0 justify-center">
            <h4 className="text-[12px] md:text-[16px] font-semibold text-zinc-900 line-clamp-1 tracking-tight leading-tight uppercase">
              {product.name}
            </h4>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-[14px] md:text-[18px] font-semibold text-zinc-900 leading-none">
                {isVariantPrice && !selectedVariant && (
                  <span className="mr-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                    From
                  </span>
                )}
                {currency}
                {formatPrice(priceNow)}
              </span>
              {showVatLabel && (
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">
                  inc. VAT
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right/Bottom: Actions */}
        <div className="flex items-center gap-2 md:gap-6 w-full md:w-auto shrink-0 border-t md:border-t-0 border-zinc-100 pt-2 md:pt-0">
          <div className="flex items-center gap-3 shrink-0 h-11 md:h-12">
            <span className="hidden lg:inline-block text-xs font-semibold text-zinc-400 uppercase tracking-widest">
              Quantity
            </span>
            <div className="h-full">
              <QuantitySelector
                quantity={quantity}
                setQuantity={setQuantity}
                maxQuantity={availableQuantity}
              />
            </div>
          </div>

          <AddToBasketButton
            product={{
              id: product.id,
              variant_id: priceVariant?.id,
              name: product.name,
              price: priceNow,
              image: product.images[0] || '',
            }}
            quantity={quantity}
            disabled={isOutOfStock}
            variant="outline"
            className="flex-1 md:flex-none h-11 md:h-12 px-6 md:px-10 text-xs md:text-sm font-semibold uppercase tracking-widest whitespace-nowrap transition-all active:scale-95 min-w-0 md:min-w-45"
          />
        </div>
      </div>

      {/* Mobile-only safe area padding (for iPhones with notches) */}
      <div className="h-[env(safe-area-inset-bottom)] bg-transparent" />
    </div>
  );
}
