'use client';

import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';

interface HighlightItem {
  name: string;
  image: string;
  href: string;
  subtitle?: string;
}

const CATEGORIES: HighlightItem[] = [
  {
    name: 'Signature Gels',
    subtitle: 'SHOP THE CORE',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/cat-gel-polish.jpg',
    href: '/product-category/gel-polish',
  },
  {
    name: 'Artistry Tools',
    subtitle: 'WHETTING THE CRAFT',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/brush.jpg',
    href: '/product-category/nail-brushes',
  },
  {
    name: 'Care & Rituals',
    subtitle: 'SOOTHE THE SENSES',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/hand-lotions.jpg',
    href: '/product-category/hand-body-lotions',
  },
];

/* ── single category card ─────────────────────────────────── */
function CategoryCard({ item, imageClassName }: { item: HighlightItem; imageClassName?: string }) {
  return (
    <Link href={item.href} className="group flex flex-col gap-3">
      {/* image */}
      <div
        className={cn(
          'relative w-full overflow-hidden bg-zinc-100',
          imageClassName ?? 'aspect-square',
        )}
      >
        <Image
          src={item.image}
          alt={item.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
        />
      </div>

      {/* text below image */}
      <div className="px-0.5">
        <h3 className="text-sm font-bold tracking-wide text-black transition-colors duration-200 group-hover:text-color-primary-500">
          {item.name}
        </h3>
        {item.subtitle && (
          <p className="mt-0.5 text-[10px] tracking-[0.2em] text-zinc-400 uppercase">
            {item.subtitle}
          </p>
        )}
      </div>
    </Link>
  );
}

/* ── public props ─────────────────────────────────────────── */
export interface HighlightCategoryProps {
  className?: string;
  /** override category items */
  items?: HighlightItem[];
}

/* ── component ────────────────────────────────────────────── */
export default function HighlightCategory({ className, items }: HighlightCategoryProps = {}) {
  const cats = items && items.length > 0 ? items : CATEGORIES;

  return (
    <section className={cn('w-full', className)}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ── section header ─────────────────────────────── */}
        <div className="flex items-end justify-between mb-6">
          <div>
            <p className="text-[10px] tracking-[0.25em] text-zinc-400 uppercase mb-1">EXPLORE</p>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-black">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/product-category"
            className="text-xs tracking-widest uppercase text-black transition-colors duration-200 hover:text-color-primary-500 font-medium"
          >
            Explore All →
          </Link>
        </div>

        {/* ── grid ───────────────────────────────────────── */}
        {cats.length === 3 ? (
          /* reference-image layout: 1 large left + 2 smaller right */
          <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] gap-4 md:gap-6">
            <CategoryCard
              item={cats[0]!}
              imageClassName="aspect-[3/4] md:aspect-auto md:h-[420px]"
            />
            <div className="grid grid-cols-2 gap-4 md:contents">
              <CategoryCard item={cats[1]!} imageClassName="aspect-square md:h-[420px]" />
              <CategoryCard item={cats[2]!} imageClassName="aspect-square md:h-[420px]" />
            </div>
          </div>
        ) : (
          /* fallback: even grid for other item counts */
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {cats.map((item, idx) => (
              <CategoryCard key={idx} item={item} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
