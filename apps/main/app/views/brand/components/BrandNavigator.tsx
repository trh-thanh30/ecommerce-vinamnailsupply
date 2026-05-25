'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, LayoutGrid } from 'lucide-react';
import { type Brand } from '@repo/shared';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';

import SectionDivider from '@/app/components/ui/SectionDivider';
import { useHorizontalScroll } from '@/app/hooks/useHorizontalScroll';

interface BrandNavigatorProps {
  brands: Brand[];
  currentSlug?: string;
}

export default function BrandNavigator({ brands, currentSlug = '' }: BrandNavigatorProps) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);
  const { getVisibleItemCount, scrollByItems } = useHorizontalScroll();

  const checkScroll = useCallback(() => {
    if (!scrollRef.current) return;

    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setShowLeftArrow(scrollLeft > 5);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 5);
  }, []);

  const scheduleCheckScroll = useCallback(() => {
    if (animationFrameRef.current !== null) return;

    animationFrameRef.current = window.requestAnimationFrame(() => {
      animationFrameRef.current = null;
      checkScroll();
    });
  }, [checkScroll]);

  useEffect(() => {
    if (brands.length <= 8) return;

    checkScroll();
    const el = scrollRef.current;
    if (!el) return;

    el.addEventListener('scroll', scheduleCheckScroll, { passive: true });
    window.addEventListener('resize', scheduleCheckScroll);

    return () => {
      el.removeEventListener('scroll', scheduleCheckScroll);
      window.removeEventListener('resize', scheduleCheckScroll);
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [brands.length, checkScroll, scheduleCheckScroll]);

  const scroll = (direction: 'left' | 'right') => {
    const container = scrollRef.current;
    if (!container) return;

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

  if (brands.length === 0) {
    return null;
  }

  return (
    <div className="relative z-20 mb-12 w-full">
      <SectionDivider title="Explore Brands" icon={LayoutGrid} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {brands.length <= 8 && (
          <div className="hidden flex-wrap justify-center gap-x-8 gap-y-8 py-2 sm:flex">
            {brands.map((brand) => (
              <BrandLink key={brand.id} brand={brand} isActive={brand.slug === currentSlug} />
            ))}
          </div>
        )}

        {brands.length > 8 && (
          <div className="group/slider relative hidden w-full sm:block">
            {showLeftArrow && (
              <button
                type="button"
                onClick={() => scroll('left')}
                className="invisible absolute left-2 top-12 z-30 -translate-y-1/2 rounded-full border border-primary-100 bg-white p-2.5 text-primary-500 opacity-0 shadow-md transition-all duration-300 hover:bg-primary-50 hover:text-primary-600 group-hover/slider:visible group-hover/slider:opacity-100 xl:-left-12"
                aria-label="Scroll left"
              >
                <ChevronRight size={16} className="rotate-180" />
              </button>
            )}

            <div
              ref={scrollRef}
              className="flex w-full gap-x-9 overflow-x-auto px-12 pb-4 pt-1 scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {brands.map((brand) => (
                <BrandLink
                  key={brand.id}
                  brand={brand}
                  isActive={brand.slug === currentSlug}
                  compact
                />
              ))}
            </div>

            {showRightArrow && (
              <button
                type="button"
                onClick={() => scroll('right')}
                className="invisible absolute right-2 top-12 z-30 -translate-y-1/2 rounded-full border border-primary-100 bg-white p-2.5 text-primary-500 opacity-0 shadow-md transition-all duration-300 hover:bg-primary-50 hover:text-primary-600 group-hover/slider:visible group-hover/slider:opacity-100 xl:-right-12"
                aria-label="Scroll right"
              >
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        )}

        <div className="block space-y-4 sm:hidden">
          <div className="space-y-1.5">
            <label
              htmlFor="brand-select"
              className="block text-[10px] font-semibold uppercase tracking-widest text-zinc-400"
            >
              Quick Select Brand
            </label>
            <Select
              value={currentSlug ? `/brand/${currentSlug}` : undefined}
              onValueChange={(value) => {
                if (value) {
                  router.push(value);
                }
              }}
            >
              <SelectTrigger className="flex h-12 w-full items-center justify-between rounded-xl border border-primary-100 bg-white px-4 text-sm font-medium text-zinc-700 shadow-xs focus:border-primary-500 focus:ring-primary-500 [&>svg]:hidden">
                <SelectValue placeholder="Select a brand" />
              </SelectTrigger>
              <SelectContent
                side="bottom"
                align="start"
                sideOffset={6}
                avoidCollisions={false}
                className="rounded-xl border border-primary-100 bg-white shadow-lg"
              >
                {brands.map((brand) => (
                  <SelectItem
                    key={brand.id}
                    value={`/brand/${brand.slug}`}
                    className="cursor-pointer font-medium text-zinc-700 hover:bg-primary-50 hover:text-primary-600"
                  >
                    {brand.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}

function BrandLink({
  brand,
  compact = false,
  isActive,
}: {
  brand: Brand;
  compact?: boolean;
  isActive: boolean;
}) {
  const initials = brand.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <Link
      href={`/brand/${brand.slug}`}
      className={`group flex flex-col items-center text-center ${
        compact ? 'w-24 shrink-0 snap-start' : 'max-w-[120px]'
      }`}
    >
      <div
        className={`relative h-24 w-24 overflow-hidden rounded-full border bg-white p-1 transition-all duration-300 group-hover:border-primary-400 group-hover:ring-2 group-hover:ring-primary-300/40 group-hover:ring-offset-2 group-hover:shadow-md group-hover:shadow-primary-300/10 ${
          isActive
            ? 'border-primary-400 ring-2 ring-primary-300/40 ring-offset-2'
            : 'border-primary-100'
        }`}
      >
        <div className="relative h-full w-full overflow-hidden rounded-full">
          {brand.logo_url ? (
            <Image
              src={brand.logo_url}
              alt={brand.name}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-110"
              sizes="96px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-primary-50 via-white to-pink-50 text-lg font-semibold uppercase tracking-widest text-primary-400 transition-colors duration-300 group-hover:text-primary-500">
              {initials}
            </div>
          )}
        </div>
      </div>
      <h3
        className={`mt-3 text-xs font-semibold uppercase tracking-wider transition-colors group-hover:text-primary-500 ${
          isActive ? 'text-primary-500' : 'text-zinc-700'
        } ${compact ? 'line-clamp-2 max-w-[96px]' : ''}`}
      >
        {brand.name}
      </h3>
    </Link>
  );
}
