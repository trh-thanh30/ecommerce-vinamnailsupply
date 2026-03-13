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
  const [currentIndex, setCurrentIndex] = useState(totalItems);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);

  const ribbonItems = useMemo(() => [...items, ...items, ...items], [items]);

  const nextSlide = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);

    setCurrentIndex((prev) => {
      const positionInSet = prev % totalItems;
      // Logic ban đầu: nếu ở vị trí 6, chỉ nhảy 1 để khớp bộ 3
      if (positionInSet === 6) return prev + 1;
      return prev + 3;
    });
  }, [isTransitioning, totalItems]);

  const prevSlide = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);

    setCurrentIndex((prev) => {
      const positionInSet = prev % totalItems;
      if (positionInSet === 0) return prev - 1;
      return prev - 3;
    });
  }, [isTransitioning, totalItems]);

  const onTransitionEnd = () => {
    setIsTransitioning(false);
    // Normalize: đưa về bộ ở giữa để đảm bảo vòng lặp vô tận
    const normalized = currentIndex % totalItems;
    setCurrentIndex(totalItems + normalized);
  };

  // Drag Handlers
  const handleDragStart = (
    e: React.PointerEvent | React.MouseEvent | React.TouchEvent,
    clientX: number,
  ) => {
    // Nếu click vào nút điều hướng, không bắt đầu drag
    if ((e.target as HTMLElement).closest('button')) return;

    setIsTransitioning(false);
    setIsDragging(true);
    setStartX(clientX);
    setDragOffset(0);

    // Sync về vị trí thật ngay khi chạm
    const normalized = currentIndex % totalItems;
    setCurrentIndex(totalItems + normalized);
  };

  const handleDragMove = (clientX: number) => {
    if (!isDragging) return;
    const currentOffset = clientX - startX;
    setDragOffset(currentOffset);
  };

  const handleDragEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const threshold = 50;
    if (Math.abs(dragOffset) > threshold) {
      if (dragOffset < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    } else {
      setIsTransitioning(true);
    }
    setDragOffset(0);
  };

  const renderItemContent = (category: HighlightItem) => {
    const isViewAll = category.name === '';
    return (
      <div className="flex flex-col items-center w-full cursor-pointer group">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-pink-500 flex items-center justify-center group-hover:bg-pink-500 transition-all duration-500 ease-in-out">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border border-pink-500 overflow-hidden bg-white group-hover:scale-110 transition-transform duration-500 ease-in-out relative">
            <Image
              src={category.image}
              alt={category.name || 'View all'}
              fill
              className="object-cover"
            />
          </div>
        </div>
        {!isViewAll && (
          <div className="text-center mt-3 px-1 space-y-1 w-full overflow-hidden">
            <p className="text-[10px] sm:text-[11px] tracking-tighter leading-tight line-clamp-2 uppercase font-bold text-zinc-800">
              {category.name}
            </p>
          </div>
        )}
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
        <div
          className="md:hidden relative select-none touch-pan-y overflow-visible"
          onPointerDown={(e) => handleDragStart(e, e.clientX)}
          onPointerMove={(e) => handleDragMove(e.clientX)}
          onPointerUp={handleDragEnd}
          onPointerLeave={handleDragEnd}
        >
          {totalItems > 3 ? (
            <>
              <div
                className={`flex will-change-transform ${isTransitioning && !isDragging ? 'transition-transform duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]' : 'transition-none'}`}
                style={{
                  transform: `translateX(calc(-${currentIndex * 33.333}% + ${dragOffset}px))`,
                }}
                onTransitionEnd={onTransitionEnd}
              >
                {ribbonItems.map((item, idx) => (
                  <Link
                    key={idx}
                    href={isDragging ? '#' : item.href || '#'}
                    onClick={(e) => isDragging && e.preventDefault()}
                    className="w-1/3 shrink-0 px-1"
                  >
                    {renderItemContent(item)}
                  </Link>
                ))}
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  prevSlide();
                }}
                className="absolute left-0 top-[40%] -translate-y-1/2 z-10 p-1.5 bg-white/90 rounded-full shadow-md text-pink-500 -ml-2 border border-pink-100 active:scale-95 transition-transform"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  nextSlide();
                }}
                className="absolute right-0 top-[40%] -translate-y-1/2 z-10 p-1.5 bg-white/90 rounded-full shadow-md text-pink-500 -mr-2 border border-pink-100 active:scale-95 transition-transform"
              >
                <ChevronRight size={18} />
              </button>
            </>
          ) : (
            <div className="flex justify-center gap-2">
              {items.map((item, idx) => (
                <Link key={idx} href={item.href || '#'} className="w-1/3 shrink-0 px-1">
                  {renderItemContent(item)}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
