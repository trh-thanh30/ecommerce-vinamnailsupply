'use client';

import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import ProductCard, { ProductCardItem } from '@/app/components/products/ProductCard';

import { useProducts } from '@/app/hooks/useProduct';

export default function RelatedProducts() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const { data: productsData, isLoading } = useProducts({
    limit: 20,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const products = productsData?.data;

  const scrollProducts = (direction: 'prev' | 'next') => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const firstItem = scroller.firstElementChild as HTMLElement | null;
    const gap = Number.parseFloat(window.getComputedStyle(scroller).columnGap || '0');
    const itemWidth = firstItem?.getBoundingClientRect().width ?? scroller.clientWidth;
    const scrollAmount = (itemWidth + gap) * 5;

    scroller.scrollBy({
      left: direction === 'next' ? scrollAmount : -scrollAmount,
      behavior: 'smooth',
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
      <div className="flex items-center justify-between mb-10">
        <h2 className="text-[16px] md:text-[20px] font-semibold uppercase tracking-[0.2em] text-primary-500">
          Related Products
        </h2>
      </div>

      <div className="md:hidden">
        <ProductCard products={products} />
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
          ref={scrollerRef}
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
