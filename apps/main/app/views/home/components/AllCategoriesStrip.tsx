'use client';

import SectionDivider from '@/app/components/ui/SectionDivider';
import { useCategoryTree } from '@/app/hooks/useCategory';
import { isVisibleCategory } from '@/app/utils/category-display';
import { Skeleton } from '@repo/ui/skeleton';
import { ChevronLeft, ChevronRight, Tags } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useRef } from 'react';

const MAX_CATEGORY_CARDS = 6;

function formatProductCount(count?: number) {
  if (typeof count !== 'number') {
    return 'Category';
  }

  return `${count} ${count === 1 ? 'Product' : 'Products'}`;
}

export default function AllCategoriesStrip() {
  const { data: categories = [], isLoading } = useCategoryTree();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const visibleCategories = useMemo(
    () => categories.filter(isVisibleCategory).sort((a, b) => a.sort_order - b.sort_order),
    [categories],
  );
  const categoryCards = visibleCategories.slice(0, MAX_CATEGORY_CARDS);

  const scrollCategories = (direction: 'left' | 'right') => {
    const container = scrollContainerRef.current;

    if (!container) {
      return;
    }

    container.scrollBy({
      left: direction === 'left' ? -container.clientWidth : container.clientWidth,
      behavior: 'smooth',
    });
  };

  if (isLoading) {
    return (
      <section className="bg-white ">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col items-center gap-3 text-center">
            <Skeleton className="h-8 w-72 rounded-full" />
            <Skeleton className="h-5 w-full max-w-xl rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: MAX_CATEGORY_CARDS }).map((_, index) => (
              <Skeleton key={index} className="h-64 rounded-md md:h-72" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (categoryCards.length === 0) {
    return null;
  }

  return (
    <section className="space-y-8 bg-white">
      <SectionDivider
        title="Discover Our Categories"
        icon={Tags}
        actionHref="/product-category"
        actionLabel="View all"
        spacing="none"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative">
          <button
            type="button"
            aria-label="Previous categories"
            onClick={() => scrollCategories('left')}
            className="absolute left-0 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 text-primary-400 transition hover:text-primary-500 sm:hidden"
          >
            <ChevronLeft className="h-8 w-8" strokeWidth={2.5} />
          </button>
          <button
            type="button"
            aria-label="Next categories"
            onClick={() => scrollCategories('right')}
            className="absolute right-0 top-1/2 z-10 translate-x-1/2 -translate-y-1/2 text-primary-400 transition hover:text-primary-500 sm:hidden"
          >
            <ChevronRight className="h-8 w-8" strokeWidth={2.5} />
          </button>

          <div
            ref={scrollContainerRef}
            className="custom-scrollbar -mx-2 flex snap-x snap-mandatory gap-5 overflow-x-auto px-2 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-6 lg:gap-4"
          >
            <Link
              href="/product-category"
              className="group flex min-h-[252px] w-[calc((100%_-_1.25rem)/2)] shrink-0 snap-start flex-col items-center justify-center rounded-md border border-primary-100 bg-primary-50/40 px-4 text-center shadow-[0_1px_4px_rgba(24,24,27,0.08)] transition hover:-translate-y-0.5 hover:border-primary-200 hover:bg-primary-50 sm:hidden"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-primary-100 bg-white text-primary-400">
                <Tags className="h-5 w-5" />
              </span>
              <span className="mt-4 text-sm font-medium uppercase text-primary-400">View All</span>
              <span className="mt-1 text-xs uppercase text-primary-400/70">Categories</span>
            </Link>

            {categoryCards.map((category) => {
              const imageUrl =
                category.thumbnail_url || category.image_url || '/images/vinam-no-image-card.svg';
              const productCount = formatProductCount(category._count?.products);
              const isPlaceholderImage = !category.thumbnail_url && !category.image_url;

              return (
                <Link
                  key={category.id}
                  href={`/product-category/${category.slug}`}
                  className="group flex min-h-[252px] w-[calc((100%_-_1.25rem)/2)] shrink-0 snap-start flex-col overflow-hidden rounded-md border border-zinc-100 bg-white shadow-[0_1px_4px_rgba(24,24,27,0.08)] transition hover:-translate-y-0.5 hover:border-zinc-200 hover:shadow-md sm:min-h-64 sm:w-auto sm:shrink md:min-h-72"
                >
                  <div className="relative flex-1 bg-white">
                    <Image
                      src={imageUrl}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                      className={`transition duration-700 group-hover:scale-105 ${
                        isPlaceholderImage ? 'object-cover' : 'object-contain p-2'
                      }`}
                    />
                  </div>
                  <div className="px-4 pb-6 pt-2 text-center">
                    <p className="line-clamp-2 text-sm font-medium uppercase text-zinc-900 transition group-hover:text-primary-400">
                      {category.name}
                    </p>
                    <p className="mt-1 text-xs uppercase text-zinc-600">{productCount}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
