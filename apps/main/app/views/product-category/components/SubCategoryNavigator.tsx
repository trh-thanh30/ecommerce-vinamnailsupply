'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import { LayoutGrid, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { Category } from '@repo/shared';
import { useHorizontalScroll } from '@/app/hooks/useHorizontalScroll';

interface SubCategoryNavigatorProps {
  parentSlug: string;
  subCategories: Category[];
}

export default function SubCategoryNavigator({
  parentSlug,
  subCategories,
}: SubCategoryNavigatorProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);
  const { getVisibleItemCount, scrollByItems } = useHorizontalScroll();
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'start',
    containScroll: 'trimSnaps',
    slidesToScroll: 3,
  });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const updateEmblaButtons = useCallback(() => {
    if (!emblaApi) return;

    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    updateEmblaButtons();
    emblaApi.on('select', updateEmblaButtons);
    emblaApi.on('reInit', updateEmblaButtons);

    return () => {
      emblaApi.off('select', updateEmblaButtons);
      emblaApi.off('reInit', updateEmblaButtons);
    };
  }, [emblaApi, updateEmblaButtons]);

  const checkScroll = useCallback(() => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 5);
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 5);
    }
  }, []);

  const scheduleCheckScroll = useCallback(() => {
    if (animationFrameRef.current !== null) return;

    animationFrameRef.current = window.requestAnimationFrame(() => {
      animationFrameRef.current = null;
      checkScroll();
    });
  }, [checkScroll]);

  useEffect(() => {
    if (subCategories.length > 6) {
      checkScroll();
      const el = scrollRef.current;
      if (el) {
        el.addEventListener('scroll', scheduleCheckScroll, { passive: true });
        window.addEventListener('resize', scheduleCheckScroll);
      }
      return () => {
        if (el) {
          el.removeEventListener('scroll', scheduleCheckScroll);
        }
        window.removeEventListener('resize', scheduleCheckScroll);
        if (animationFrameRef.current !== null) {
          window.cancelAnimationFrame(animationFrameRef.current);
        }
      };
    }
  }, [subCategories.length, checkScroll, scheduleCheckScroll]);

  const scroll = (direction: 'left' | 'right') => {
    const container = scrollRef.current;
    if (!container) return;

    // Scroll bằng bội số của item width (96px) để tránh lệch item
    const itemWidth = 96;
    const gap = 36;
    const visibleItems = getVisibleItemCount(container, itemWidth, gap);
    scrollByItems(container, {
      direction,
      items: Math.max(1, visibleItems - 1),
      itemWidth,
      gap,
    });
  };

  const getCategoryInitials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();

  const renderCategoryImage = (sub: Category) => {
    const subImage = sub.image_url || sub.thumbnail_url;

    if (subImage) {
      return (
        <Image
          src={subImage}
          alt={sub.name}
          fill
          className="object-contain transition-transform duration-500 group-hover:scale-110"
          sizes="96px"
        />
      );
    }

    return (
      <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-primary-50 via-white to-pink-50 text-lg font-medium uppercase tracking-widest text-primary-400 transition-colors duration-300 group-hover:text-primary-500">
        {getCategoryInitials(sub.name)}
      </div>
    );
  };

  return (
    <div className="w-full mb-12 relative z-20">
      {/* Reusing the shared SectionDivider component for 100% styling consistency */}
      <SectionDivider
        title="Explore Sub-Categories"
        icon={LayoutGrid}
        containerClassName="max-w-[1440px]"
      />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Circle Badges for Desktop & Tablet - Simple Flexwrap (<= 6 categories) */}
        {subCategories.length <= 8 && (
          <div className="hidden sm:flex flex-wrap justify-center gap-x-8 gap-y-8 py-2">
            {subCategories.map((sub) => {
              const subUrl = `/product-category/${parentSlug}/${sub.slug}#product-listing-top`;

              return (
                <Link
                  key={sub.id}
                  href={subUrl}
                  className="group flex flex-col items-center text-center max-w-[120px] cursor-pointer"
                >
                  {/* Outer circle with glow hover effect */}
                  <div className="relative w-24 h-24 rounded-full overflow-hidden border border-primary-100 p-1 bg-white transition-all duration-300 group-hover:border-primary-400 group-hover:ring-2 group-hover:ring-primary-300/40 group-hover:ring-offset-2 group-hover:shadow-md group-hover:shadow-primary-300/10">
                    <div className="relative w-full h-full rounded-full overflow-hidden">
                      {renderCategoryImage(sub)}
                    </div>
                  </div>
                  {/* Category Name below */}
                  <h3 className="mt-3 font-medium text-zinc-700 text-xs uppercase tracking-wider group-hover:text-primary-500 transition-colors">
                    {sub.name}
                  </h3>
                </Link>
              );
            })}
          </div>
        )}

        {/* Circle Badges with Slider/Carousel for Desktop & Tablet (> 6 categories) */}
        {subCategories.length > 8 && (
          <div className="hidden sm:block relative group/slider w-full">
            {/* Left Nav Button */}
            {showLeftArrow && (
              <button
                onClick={() => scroll('left')}
                className="absolute left-2 xl:-left-12 top-12 -translate-y-1/2 z-30 p-2.5 rounded-full bg-white border border-primary-100 shadow-md text-primary-500 hover:bg-primary-50 hover:text-primary-600 transition-all duration-300 cursor-pointer opacity-0 invisible group-hover/slider:opacity-100 group-hover/slider:visible"
                aria-label="Scroll left"
              >
                <ChevronRight size={16} className="rotate-180" />
              </button>
            )}

            <div
              ref={scrollRef}
              className="flex gap-x-9 overflow-x-auto px-12 pb-4 pt-1 scroll-smooth w-full [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
            >
              {subCategories.map((sub) => {
                const subUrl = `/product-category/${parentSlug}/${sub.slug}#product-listing-top`;

                return (
                  <Link
                    key={sub.id}
                    href={subUrl}
                    className="group flex flex-col items-center text-center shrink-0 w-24 cursor-pointer snap-start"
                  >
                    {/* Outer circle with glow hover effect */}
                    <div className="relative w-24 h-24 rounded-full overflow-hidden border border-primary-100 p-1 bg-white transition-all duration-300 group-hover:border-primary-400 group-hover:ring-2 group-hover:ring-primary-300/40 group-hover:ring-offset-2 group-hover:shadow-md group-hover:shadow-primary-300/10">
                      <div className="relative w-full h-full rounded-full overflow-hidden">
                        {renderCategoryImage(sub)}
                      </div>
                    </div>
                    {/* Category Name below */}
                    <h3 className="mt-3 font-medium text-zinc-700 text-xs uppercase tracking-wider group-hover:text-primary-500 transition-colors line-clamp-2 max-w-[96px]">
                      {sub.name}
                    </h3>
                  </Link>
                );
              })}
            </div>

            {/* Right Nav Button */}
            {showRightArrow && (
              <button
                onClick={() => scroll('right')}
                className="absolute right-2 xl:-right-12 top-12 -translate-y-1/2 z-30 p-2.5 rounded-full bg-white border border-primary-100 shadow-md text-primary-500 hover:bg-primary-50 hover:text-primary-600 transition-all duration-300 cursor-pointer opacity-0 invisible group-hover/slider:opacity-100 group-hover/slider:visible"
                aria-label="Scroll right"
              >
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        )}

        {/* Circular category carousel for mobile */}
        <div className="relative block sm:hidden">
          <div ref={emblaRef} className="overflow-hidden px-7">
            <div className="flex -mx-2">
              {subCategories.map((sub) => {
                const subUrl = `/product-category/${parentSlug}/${sub.slug}#product-listing-top`;

                return (
                  <div key={sub.id} className="min-w-0 flex-[0_0_33.333333%] px-2">
                    <Link
                      href={subUrl}
                      className="group flex min-w-0 flex-col items-center text-center cursor-pointer"
                    >
                      <div className="relative h-20 w-20 overflow-hidden rounded-full border border-primary-100 bg-white p-1 transition-all duration-300 group-hover:border-primary-400 group-hover:ring-2 group-hover:ring-primary-300/40 group-hover:ring-offset-2 group-hover:shadow-md group-hover:shadow-primary-300/10">
                        <div className="relative h-full w-full overflow-hidden rounded-full">
                          {renderCategoryImage(sub)}
                        </div>
                      </div>
                      <h3 className="mt-3 line-clamp-2 max-w-24 font-medium text-[10px] uppercase tracking-wider text-zinc-700 transition-colors group-hover:text-primary-500">
                        {sub.name}
                      </h3>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>

          {subCategories.length > 3 && (
            <>
              <button
                type="button"
                onClick={() => emblaApi?.scrollPrev()}
                disabled={!canScrollPrev}
                className="absolute left-0 top-10 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-primary-100 bg-white text-primary-500 shadow-sm transition-colors hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
                aria-label="Previous subcategories"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => emblaApi?.scrollNext()}
                disabled={!canScrollNext}
                className="absolute right-0 top-10 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-primary-100 bg-white text-primary-500 shadow-sm transition-colors hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
                aria-label="Next subcategories"
              >
                <ChevronRight size={16} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
