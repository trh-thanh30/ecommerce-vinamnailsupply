'use client';

import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import useSlider from '@/app/hooks/useSlider';
import NavigationArrow from '@/app/components/ui/NavigationArrow';

interface HighlightItem {
  name: string;
  image: string;
  href: string;
  subtitle?: string;
  borderColor?: string;
}

const CATEGORIES_SET_1: HighlightItem[] = [
  {
    name: 'HAND\n&\nBODY\nLOTIONS',
    subtitle: 'COLLECTION',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/hand-lotions.jpg',
    href: '/product-category/hand-body-lotions',
    borderColor: 'border-pink-200',
  },
  {
    name: 'NAIL\nSALON\nESSENTIALS',
    subtitle: 'COLLECTION',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2023/01/essentials-thumb-300x360.jpg',
    href: '/product-category/nail-salon-essentials',
    borderColor: 'border-emerald-200',
  },
  {
    name: 'ACRYLIC\nPOWDERS',
    subtitle: 'COLLECTION',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/thumbnail_acrylic-powders.jpg',
    href: '/product-category/acrylic-powders',
    borderColor: 'border-pink-200',
  },
  {
    name: 'GEL\nPOLISH',
    subtitle: 'COLLECTION',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/cat-gel-polish.jpg',
    href: '/product-category/gel-polish',
    borderColor: 'border-gold/30',
  },
];

const CATEGORIES_SET_2: HighlightItem[] = [
  {
    name: 'ELECTRICAL\nEQUIPMENT',
    subtitle: 'PROFESSIONAL',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/electricals.jpg',
    href: '/product-category/electrical',
    borderColor: 'border-emerald-200',
  },
  {
    name: 'NAIL\nBRUSHES',
    subtitle: 'COLLECTION',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/brush.jpg',
    href: '/product-category/nail-brushes',
    borderColor: 'border-gold/30',
  },
  {
    name: 'NAIL\nART',
    subtitle: 'CREATIVE',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2023/01/essentials-thumb-300x360.jpg',
    href: '/product-category/nail-art',
    borderColor: 'border-pink-200',
  },
  {
    name: 'SEE\nALL\nCATEGORIES',
    subtitle: 'EXPLORE',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/see-all-cats-300x314.jpg',
    href: '/product-category',
    borderColor: 'border-emerald-200',
  },
];

const ALL_SETS = [CATEGORIES_SET_1, CATEGORIES_SET_2];
const slides = [ALL_SETS[ALL_SETS.length - 1], ...ALL_SETS, ALL_SETS[0]];

function CategoryCard({
  item,
  className,
  isLarge = false,
}: {
  item: HighlightItem;
  className?: string;
  isLarge?: boolean;
}) {
  return (
    <Link
      href={item.href}
      className={cn(
        'group relative block overflow-hidden rounded-4xl border-2 shadow-sm transition-all duration-700 hover:shadow-2xl hover:scale-[1.01]',
        item.borderColor || 'border-[#eaddcf]',
        className,
      )}
    >
      <div className="absolute inset-0">
        <Image
          src={item.image}
          alt={item.name.replace(/\n/g, ' ')}
          fill
          className="object-cover transition-transform duration-1000 group-hover:scale-110"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-linear-to-r from-black/60 via-black/20 to-transparent group-hover:from-black/70 transition-colors" />
      </div>

      <div className="relative h-full p-6 md:p-8 flex flex-col justify-center items-start text-white">
        {item.subtitle && (
          <span className="text-xs font-black tracking-widest opacity-80 mb-2 uppercase">
            {item.subtitle}
          </span>
        )}
        <h3
          className={cn(
            'font-black leading-[1.1] uppercase tracking-tighter whitespace-pre-line',
            isLarge ? 'text-3xl md:text-5xl' : 'text-xl md:text-2xl',
          )}
        >
          {item.name}
        </h3>
        <div className="mt-4 w-0 h-1 bg-white transition-all duration-500 group-hover:w-12" />
      </div>
    </Link>
  );
}

export interface HighlightCategoryProps {
  items?: HighlightItem[];
  backgroundColor?: string;
  className?: string;
  gridCols?: number;
  textAlign?: 'left' | 'center' | 'right';
}

export default function HighlightCategory({
  items,
  backgroundColor,
  className,
  gridCols,
  textAlign,
}: HighlightCategoryProps = {}) {
  const {
    activeIndex,
    displayIndex,
    isTransitioning,
    onTransitionEnd,
    nextSlide,
    prevSlide,
    goToSlide,
  } = useSlider({
    totalSlides: ALL_SETS.length,
    autoplayInterval: 8000,
  });

  const allCategories = [...CATEGORIES_SET_1, ...CATEGORIES_SET_2];

  const getGridColsClass = (cols?: number) => {
    switch (cols) {
      case 2:
        return 'grid-cols-2';
      case 3:
        return 'grid-cols-2 md:grid-cols-3';
      case 4:
        return 'grid-cols-2 lg:grid-cols-4';
      case 5:
        return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5';
      case 6:
        return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6';
      default:
        return 'grid-cols-1 lg:grid-cols-2';
    }
  };

  if (items && items.length > 0) {
    return (
      <section className={cn('w-full py-8 md:py-12 group', backgroundColor, className)}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={cn('grid gap-4', getGridColsClass(gridCols))}>
            {items.map((item, idx) => (
              <CategoryCard
                key={idx}
                item={item}
                className={cn('h-[250px] md:h-[300px]', textAlign ? `text-${textAlign}` : '')}
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={cn('w-full py-8 md:py-12 group', backgroundColor, className)}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Mobile View: Horizontal Scroll Snapping */}
        <div className="lg:hidden">
          <div className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide gap-4 py-4 -mx-4 px-4">
            {allCategories.map((item, idx) => (
              <div key={idx} className="min-w-[80%] snap-start shrink-0">
                <CategoryCard item={item} className="h-[300px] md:h-[350px]" />
              </div>
            ))}
          </div>
        </div>

        {/* Desktop View: Existing Slider Grid */}
        <div className="hidden lg:block overflow-hidden select-none">
          <div
            onTransitionEnd={onTransitionEnd}
            className={cn(
              'flex h-full will-change-transform',
              isTransitioning && 'transition-transform duration-700 ease-in-out',
            )}
            style={{
              transform: `translateX(-${displayIndex * 100}%)`,
            }}
          >
            {slides.map((set, setIndex) => {
              if (!set || set.length < 4) return null;

              return (
                <div key={setIndex} className="w-full shrink-0">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-auto lg:h-[600px]">
                    {/* Left Side: Large Card */}
                    <CategoryCard
                      item={set[0] as HighlightItem}
                      isLarge
                      className="h-[300px] md:h-[450px] lg:h-full"
                    />

                    {/* Right Side: Grid of smaller cards */}
                    <div className="grid grid-cols-2 grid-rows-2 gap-4 h-[400px] md:h-[500px] lg:h-full">
                      <CategoryCard
                        item={set[1] as HighlightItem}
                        className="col-span-1 row-span-1"
                      />
                      <CategoryCard
                        item={set[2] as HighlightItem}
                        className="col-span-1 row-span-1"
                      />
                      <CategoryCard
                        item={set[3] as HighlightItem}
                        className="col-span-2 row-span-1"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Navigation Arrows (Desktop Only) */}
        <div className="hidden lg:block">
          <NavigationArrow direction="left" onClick={prevSlide} />
          <NavigationArrow direction="right" onClick={nextSlide} />
        </div>

        {/* Bottom Pagination Pill (Desktop Only) */}
        <div className="hidden lg:flex mt-12 justify-center items-center gap-2">
          {ALL_SETS.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={cn(
                'transition-all duration-500 rounded-full cursor-pointer',
                index === activeIndex
                  ? 'w-8 h-2 bg-emerald'
                  : 'w-2 h-2 bg-zinc-300 hover:bg-zinc-400',
              )}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
