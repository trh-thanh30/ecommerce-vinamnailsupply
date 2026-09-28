'use client';

import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { ProductCardItem } from '@/app/components/products/ProductCard';

import { useRelatedProducts } from '@/app/hooks/useProduct';

export default function RelatedProducts({ productId }: { productId: string }) {
  const [mobileEmblaRef, mobileEmblaApi] = useEmblaCarousel({
    align: 'start',
    loop: true,
    slidesToScroll: 2,
  });
  const [desktopEmblaRef, desktopEmblaApi] = useEmblaCarousel({
    align: 'start',
    loop: true,
    slidesToScroll: 5,
  });

  const { data: products = [], isLoading } = useRelatedProducts(productId, 50);

  const scrollProducts = (direction: 'prev' | 'next') => {
    if (direction === 'prev') desktopEmblaApi?.scrollPrev();
    else desktopEmblaApi?.scrollNext();
  };

  const scrollMobileProducts = (direction: 'prev' | 'next') => {
    if (direction === 'prev') mobileEmblaApi?.scrollPrev();
    else mobileEmblaApi?.scrollNext();
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-400"></div>
      </div>
    );
  }

  if (!products.length) return null;

  return (
    <div>
      <div className="mb-10 flex items-center justify-between gap-4">
        <h2 className="text-sm md:text-[20px] font-medium uppercase tracking-[0.2em] text-primary-500">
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

      <div className="group relative overflow-hidden md:hidden">
        <div ref={mobileEmblaRef} className="overflow-hidden">
          <div className="flex gap-3 py-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex h-full min-w-0 shrink-0 basis-[calc((100%-0.75rem)/2)] flex-col"
              >
                <ProductCardItem product={product} />
              </div>
            ))}
          </div>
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

        <div ref={desktopEmblaRef} className="min-w-0 overflow-hidden">
          <div className="flex gap-3 pb-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="h-full min-w-0 shrink-0 basis-[78%] sm:basis-[42%] md:basis-[31%] lg:basis-[23%] xl:basis-[calc((100%-48px)/5)]"
              >
                <ProductCardItem product={product} />
              </div>
            ))}
          </div>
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
