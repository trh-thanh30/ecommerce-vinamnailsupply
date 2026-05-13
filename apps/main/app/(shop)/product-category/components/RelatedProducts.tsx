'use client';

import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { ProductCardItem } from '@/app/components/products/ProductCard';

import { useProducts } from '@/app/hooks/useProduct';
import { useHorizontalScroll } from '@/app/hooks/useHorizontalScroll';

export default function RelatedProducts() {
  const mobileScrollerRef = useRef<HTMLDivElement>(null);
  const desktopScrollerRef = useRef<HTMLDivElement>(null);
  const { scrollByItems } = useHorizontalScroll();

  const { data: productsData, isLoading } = useProducts({
    limit: 20,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const products = productsData?.data;

  const scrollProducts = (direction: 'prev' | 'next') => {
    scrollByItems(desktopScrollerRef.current, {
      direction,
      items: 5,
    });
  };

  const scrollMobileProducts = (direction: 'prev' | 'next') => {
    scrollByItems(mobileScrollerRef.current, {
      direction,
      items: 2,
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-400"></div>
      </div>
    );
  }

  return (
    <div className="mt-20 border-y border-zinc-100 py-12">
      <div className="mb-10 flex items-center justify-between gap-4">
        <h2 className="text-[16px] md:text-[20px] font-semibold uppercase tracking-[0.2em] text-primary-500">
          Related Products
        </h2>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => scrollMobileProducts('prev')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-400 text-white shadow-lg shadow-primary-400/25 transition-all duration-300 hover:bg-primary-500 active:scale-95"
            aria-label="Previous related products"
          >
            <ChevronLeft size={18} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={() => scrollMobileProducts('next')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-400 text-white shadow-lg shadow-primary-400/25 transition-all duration-300 hover:bg-primary-500 active:scale-95"
            aria-label="Next related products"
          >
            <ChevronRight size={18} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className="md:hidden relative group overflow-hidden">
        <div
          ref={mobileScrollerRef}
          className="grid grid-flow-col auto-cols-[calc((100%-0.75rem)/2)] overflow-x-auto snap-x snap-mandatory scrollbar-hide gap-3 py-4 scroll-smooth"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {products?.map((product) => (
            <div key={product.id} className="snap-start h-full flex flex-col">
              <ProductCardItem product={product} />
            </div>
          ))}
        </div>
      </div>

      <div className="group/related hidden grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-3 sm:gap-5 md:grid lg:grid-cols-[48px_minmax(0,1fr)_48px]">
        <button
          type="button"
          onClick={() => scrollProducts('prev')}
          className="flex h-11 w-11 -translate-x-2 items-center justify-center rounded-full bg-primary-400 text-white opacity-0 shadow-lg shadow-primary-400/25 transition-all duration-300 hover:bg-primary-500 active:scale-95 group-hover/related:translate-x-0 group-hover/related:opacity-100 focus-visible:translate-x-0 focus-visible:opacity-100 lg:h-12 lg:w-12"
          aria-label="Previous related products"
        >
          <ChevronLeft size={22} strokeWidth={2.5} />
        </button>

        <div
          ref={desktopScrollerRef}
          className="grid min-w-0 grid-flow-col auto-cols-[78%] gap-3 overflow-x-auto scroll-smooth pb-4 scrollbar-hide sm:auto-cols-[42%] md:auto-cols-[31%] lg:auto-cols-[23%] xl:auto-cols-[calc((100%-48px)/5)]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {products?.map((product) => (
            <div key={product.id} className="h-full min-w-0">
              <ProductCardItem product={product} />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollProducts('next')}
          className="flex h-11 w-11 translate-x-2 items-center justify-center rounded-full bg-primary-400 text-white opacity-0 shadow-lg shadow-primary-400/25 transition-all duration-300 hover:bg-primary-500 active:scale-95 group-hover/related:translate-x-0 group-hover/related:opacity-100 focus-visible:translate-x-0 focus-visible:opacity-100 lg:h-12 lg:w-12"
          aria-label="Next related products"
        >
          <ChevronRight size={22} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
