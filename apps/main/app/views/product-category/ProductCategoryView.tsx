'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Layers3, ShoppingBag } from 'lucide-react';
import { type Category } from '@repo/shared';

import { useCategoryTree } from '@/app/hooks/useCategory';

const CATEGORY_PLACEHOLDER_IMAGE = '/images/vinam-no-image-card.svg';

export default function ProductCategoryView() {
  const { data: categories, isLoading } = useCategoryTree();

  const activeCategories = useMemo(() => {
    return (categories || [])
      .filter((category) => category.is_active)
      .sort((a, b) => {
        const countA = a._count?.products ?? 0;
        const countB = b._count?.products ?? 0;
        return countB - countA;
      });
  }, [categories]);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-72 animate-pulse rounded-sm border border-primary-100 bg-primary-50/40"
            />
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="bg-linear-to-b from-primary-50/25 via-white to-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <section className="mb-10 border-b border-primary-100 pb-10">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-white px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-primary-400 shadow-xs">
              <Layers3 size={14} />
              Product Categories
            </div>
            <h1 className="text-3xl font-semibold uppercase tracking-[0.16em] text-primary-500 md:text-5xl">
              Shop by Collection
            </h1>
            <p className="max-w-2xl text-sm font-medium leading-7 text-zinc-600 md:text-base">
              Browse professional nail supplies by category, from gel polish collections to tools,
              treatments, and salon essentials.
            </p>
          </div>
        </section>

        {activeCategories.length > 0 ? (
          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {activeCategories.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </section>
        ) : (
          <section className="flex min-h-[42vh] items-center justify-center rounded-sm border border-dashed border-primary-100 bg-primary-50/30 px-6 text-center">
            <div className="max-w-md space-y-3">
              <ShoppingBag size={32} className="mx-auto text-primary-400" />
              <h2 className="text-lg font-semibold uppercase tracking-[0.18em] text-zinc-900">
                No categories available
              </h2>
              <p className="text-sm font-medium text-zinc-500">
                Please check back once collections have been published.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function CategoryCard({ category }: { category: Category }) {
  const childCount = category.children?.filter((child) => child.is_active).length ?? 0;
  const productCount = category._count?.products ?? 0;

  return (
    <Link
      href={`/product-category/${category.slug}`}
      className="group flex min-h-[220px] flex-col overflow-hidden rounded-sm border border-primary-100 bg-white shadow-sm transition-colors duration-200 hover:border-primary-300 hover:shadow-md hover:shadow-primary-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 sm:min-h-[250px]"
    >
      <CategoryImage category={category} className="aspect-square" />
      <div className="flex flex-1 flex-col space-y-3 p-3 sm:space-y-4 sm:p-5">
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <h2 className="line-clamp-2 text-xs font-semibold uppercase leading-snug tracking-wide text-zinc-900 transition-colors group-hover:text-primary-500 sm:text-base">
              {category.name}
            </h2>
            <span className="w-fit shrink-0 rounded-xs border border-zinc-100 bg-zinc-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-zinc-500 transition-colors duration-200 group-hover:border-primary-200 group-hover:bg-primary-50/40 group-hover:text-primary-500 sm:px-2 sm:text-[11px]">
              {productCount.toLocaleString('vi-VN')} Products
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-primary-50 pt-3 sm:pt-4">
          <div className="flex flex-wrap gap-2">
            {childCount > 0 && <MetaPill label={`${childCount} ranges`} />}
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-primary-400 transition-colors duration-200 group-hover:text-primary-500 sm:gap-2">
            <span className="hidden text-[11px] font-semibold uppercase tracking-widest sm:inline">
              View collection
            </span>
            <ArrowRight size={16} className="shrink-0" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function CategoryImage({
  category,
  className,
  priority = false,
}: {
  category: Category;
  className: string;
  priority?: boolean;
}) {
  const image = category.image_url || category.thumbnail_url || CATEGORY_PLACEHOLDER_IMAGE;

  return (
    <div className={`relative overflow-hidden bg-primary-50/40 ${className}`}>
      {image ? (
        <Image
          src={image}
          alt={category.name}
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 25vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-primary-50/40 text-primary-300">
          <ShoppingBag size={34} />
        </div>
      )}
    </div>
  );
}

function MetaPill({ label }: { label: string }) {
  return (
    <span className="border border-primary-100 px-1.5 py-1 text-[9px] font-semibold uppercase tracking-widest text-primary-400 sm:px-2 sm:text-[10px]">
      {label}
    </span>
  );
}
