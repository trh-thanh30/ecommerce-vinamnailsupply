'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Layers3, ShoppingBag } from 'lucide-react';
import { type Category } from '@repo/shared';

import { useCategoryTree } from '@/app/hooks/useCategory';

const fallbackCategoryImages = [
  'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-400x400.jpg',
  'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2016/10/51SDs7g613L._SX425_-247x296.jpg',
  'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
  'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DC-900-500ml-300x360.png',
  'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/11/dnd-glovebox-1-300x360.jpg',
  'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/11/ARK-AB1.jpg',
];

export default function ProductCategoryView() {
  const { data: categories, isLoading } = useCategoryTree();
  const activeCategories = (categories || []).filter((category) => category.is_active);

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
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {activeCategories.map((category, index) => (
              <CategoryCard key={category.id} category={category} fallbackIndex={index} />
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

function CategoryCard({ category, fallbackIndex }: { category: Category; fallbackIndex: number }) {
  const childCount = category.children?.filter((child) => child.is_active).length ?? 0;
  const productCount = category._count?.products ?? 0;

  return (
    <Link
      href={`/product-category/${category.slug}`}
      className="group overflow-hidden rounded-sm border border-primary-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-md hover:shadow-primary-400/10"
    >
      <CategoryImage category={category} fallbackIndex={fallbackIndex} className="aspect-square" />
      <div className="space-y-4 p-5">
        <div>
          <h2 className="line-clamp-2 min-h-11 text-base font-semibold uppercase leading-snug tracking-wide text-zinc-900 transition-colors group-hover:text-primary-500">
            {category.name}
          </h2>
        </div>

        <div className="flex items-center justify-between border-t border-primary-50 pt-4">
          <div className="flex flex-wrap gap-2">
            {childCount > 0 && <MetaPill label={`${childCount} ranges`} />}
            {productCount > 0 && <MetaPill label={`${productCount} products`} />}
          </div>
          <ArrowRight
            size={16}
            className="shrink-0 text-primary-400 transition-transform group-hover:translate-x-1"
          />
        </div>
      </div>
    </Link>
  );
}

function CategoryImage({
  category,
  fallbackIndex,
  className,
  priority = false,
}: {
  category: Category;
  fallbackIndex: number;
  className: string;
  priority?: boolean;
}) {
  const image =
    category.image_url ||
    category.thumbnail_url ||
    fallbackCategoryImages[fallbackIndex % fallbackCategoryImages.length];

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
    <span className="border border-primary-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-primary-400">
      {label}
    </span>
  );
}
