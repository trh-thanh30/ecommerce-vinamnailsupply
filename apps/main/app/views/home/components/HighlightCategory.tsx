'use client';

import { useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import Image from 'next/image';

interface HighlightItem {
  name: string;
  image: string;
  href?: string;
  count?: number;
}

const DEFAULT_CATEGORIES: HighlightItem[] = [
  {
    name: 'HAND & BODY LOTIONS',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/hand-lotions.jpg',
    href: '/product-category/hand-body-lotions',
  },
  {
    name: 'NAIL SALON ESSENTIALS',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2023/01/essentials-thumb-300x360.jpg',
    href: '/product-category/nail-salon-essentials',
  },
  {
    name: 'ACRYLIC POWDERS',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/thumbnail_acrylic-powders.jpg',
    href: '/product-category/acrylic-powders',
  },
  {
    name: 'GEL POLISH',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/cat-gel-polish.jpg',
    href: '/product-category/gel-polish',
  },
  {
    name: 'ELECTRICAL',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/electricals.jpg',
    href: '/product-category/electrical',
  },
  {
    name: 'NAIL BRUSHES',
    image: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/brush.jpg',
    href: '/product-category/nail-brushes',
  },
  {
    name: '',
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/01/see-all-cats-300x314.jpg',
    href: '/product-category',
  },
];

interface HighlightCategoryProps {
  items?: HighlightItem[];
  backgroundColor?: string;
  className?: string;
  gridCols?: number;
  textAlign?: 'left' | 'center';
}

export default function HighlightCategory({
  items = DEFAULT_CATEGORIES,
  backgroundColor = 'bg-[#efefef]',
  className = '',
  gridCols = 7,
  textAlign = 'left',
}: HighlightCategoryProps) {
  const totalItems = items.length;
  // Current Index in the ribbon
  const [currentIndex, setCurrentIndex] = useState(totalItems);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Ribbon: [Original, Original, Original] to allow seamless wrap
  const ribbonItems = useMemo(() => [...items, ...items, ...items], [items]);

  const nextSlide = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);

    setCurrentIndex((prev) => {
      const positionInSet = prev % totalItems;
      // The magic: if moving from 6 to the next 0, only jump by 1 item!
      // In our 7-item list: 0,1,2(idx 0) -> 3,4,5(idx 3) -> 6,0,1(idx 6) -> 0,1,2(idx 7)
      if (positionInSet === 6) return prev + 1;
      if (positionInSet === 3) return prev + 3;
      if (positionInSet === 0) return prev + 3;
      return prev + 3; // Fallback
    });
  }, [isTransitioning, totalItems]);

  const prevSlide = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);

    setCurrentIndex((prev) => {
      const positionInSet = prev % totalItems;
      if (positionInSet === 0) return prev - 1; // From 0 back to 6
      if (positionInSet === 3) return prev - 3; // From 3 back to 0
      if (positionInSet === 6) return prev - 3; // From 6 back to 3
      return prev - 3;
    });
  }, [isTransitioning, totalItems]);

  const onTransitionEnd = () => {
    setIsTransitioning(false);
    // Normalize index to the middle set
    const normalized = currentIndex % totalItems;
    setCurrentIndex(totalItems + normalized);
  };

  const renderItemContent = (category: HighlightItem, index: number) => {
    const isViewAll = category.name === '';
    return (
      <div key={index} className="w-1/3 md:w-full shrink-0 flex justify-center px-1">
        <div className="flex flex-col items-center w-full cursor-pointer group">
          <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-32 md:h-32 rounded-full border border-pink-500 flex items-center justify-center group-hover:bg-pink-500 transition-all duration-500 ease-in-out">
            <div className="w-14 h-14 sm:w-18 sm:h-18 md:w-28 md:h-28 rounded-full border border-pink-500 overflow-hidden bg-white group-hover:scale-110 transition-transform duration-500 ease-in-out relative">
              <Image
                src={category.image}
                alt={category.name || 'View all'}
                fill
                className="object-cover"
              />
            </div>
          </div>
          {!isViewAll && (
            <div className="text-center mt-3 px-0.5 space-y-1 w-full overflow-hidden">
              <p className="text-[7px] sm:text-[9px] md:text-xs tracking-tighter leading-tight line-clamp-2 uppercase font-bold text-zinc-800">
                {category.name}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const gridColsMap: Record<number, string> = {
    2: 'md:grid-cols-2',
    3: 'md:grid-cols-3',
    4: 'md:grid-cols-4',
    5: 'md:grid-cols-5',
    6: 'md:grid-cols-6',
    7: 'md:grid-cols-7',
    8: 'md:grid-cols-8',
  };
  const gridColsClass = gridColsMap[gridCols] || 'md:grid-cols-7';

  return (
    <div className={`${backgroundColor} ${className} relative overflow-hidden`}>
      <div className="w-full">
        {/* Desktop Grid */}
        <div
          className={`hidden md:grid ${gridColsClass} gap-6 md:gap-x-4 md:gap-y-6 pt-4 ${textAlign === 'center' ? 'justify-items-center' : ''}`}
        >
          {items.map((item, index) => (
            <Link
              key={index}
              href={item.href || '#'}
              className={`w-full group ${textAlign === 'center' ? 'flex justify-center' : ''}`}
            >
              <div
                className={`flex flex-col ${textAlign === 'center' ? 'items-center' : 'items-start'} w-full cursor-pointer`}
              >
                <div className="w-24 h-24 lg:w-28 lg:h-28 xl:w-32 xl:h-32 rounded-full border border-pink-500 flex items-center justify-center group-hover:bg-pink-500 transition-all duration-500 ease-in-out">
                  <div className="w-20 h-20 lg:w-24 lg:h-24 xl:w-28 xl:h-28 rounded-full border border-pink-500 overflow-hidden bg-white group-hover:scale-110 transition-transform duration-500 ease-in-out relative">
                    <Image src={item.image} alt={item.name} fill className="object-cover" />
                  </div>
                </div>
                {item.name && (
                  <div
                    className={`mt-3 ${textAlign === 'center' ? 'text-center' : 'text-left pr-2'} w-full`}
                  >
                    <p className="text-[9px] lg:text-xs tracking-tight uppercase font-bold text-zinc-800 line-clamp-2 leading-tight">
                      {item.name}
                    </p>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>

        {/* Mobile Ribbon Slider */}
        <div className="md:hidden relative">
          <div
            className={`flex transition-transform duration-500 ease-in-out ${!isTransitioning ? 'transition-none' : ''}`}
            style={{ transform: `translateX(-${currentIndex * 33.333}%)` }}
            onTransitionEnd={onTransitionEnd}
          >
            {ribbonItems.map((item, idx) => renderItemContent(item, idx))}
          </div>

          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/80 rounded-full shadow-md text-pink-500 -ml-2"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/80 rounded-full shadow-md text-pink-500 -mr-2"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
