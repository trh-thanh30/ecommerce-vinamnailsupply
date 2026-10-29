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
        controls={
          <div className="flex items-center gap-1 sm:hidden">
            <button
              type="button"
              aria-label="Previous categories"
              onClick={() => scrollCategories('left')}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-primary-100 text-primary-400 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-500"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              aria-label="Next categories"
              onClick={() => scrollCategories('right')}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-primary-100 text-primary-400 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-500"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>
        }
        spacing="none"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          ref={scrollContainerRef}
          className="custom-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-6 lg:gap-4"
        >
          <Link
            href="/product-category"
            className="group flex min-h-63 w-[calc((100%_-_0.75rem)/2)] shrink-0 snap-start flex-col items-center justify-center rounded-md border border-primary-100 shadow-sm shadow-primary-50  px-4 text-center  transition hover:-translate-y-0.5 hover:border-primary-200 hover:bg-primary-50 sm:hidden"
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
                className="group flex min-h-63 w-[calc((100%_-_0.75rem)/2)] shrink-0 snap-start flex-col overflow-hidden rounded-md border border-primary-100 bg-white shadow-sm shadow-primary-50 transition hover:-translate-y-0.5 hover:border-primary-200  sm:min-h-64 sm:w-auto sm:shrink md:min-h-72"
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
                <div className="flex h-20 shrink-0 flex-col items-center justify-center border-t border-primary-100 px-4 py-2 text-center">
                  <p className="line-clamp-2 flex min-h-10 items-center justify-center text-sm font-medium uppercase leading-5 text-gray-800 transition group-hover:text-primary-500">
                    {category.name}
                  </p>
                  <p className="mt-1 text-xs font-medium uppercase text-gray-400">{productCount}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
