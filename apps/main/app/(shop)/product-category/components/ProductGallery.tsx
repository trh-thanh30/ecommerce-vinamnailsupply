'use client';

import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import SaleBadge from './SaleBadge';
import { useImageZoom } from '@/app/(shop)/product-category/hooks/useImageZoom';
import ProductLightbox from './ProductLightbox';
import { cn } from '@/lib/utils';
import { useHorizontalScroll } from '@/app/hooks/useHorizontalScroll';
import FallbackImage, { getImageListSrc } from '@/app/components/ui/FallbackImage';

export default function ProductGallery({
  images,
  imagePlaceholders,
  discount,
}: {
  images: string[];
  imagePlaceholders?: Record<string, string>;
  discount?: number;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const galleryImages = useMemo(() => getImageListSrc(images), [images]);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isManualScroll = useRef(false);
  const scrollTimeout = useRef<NodeJS.Timeout>(null);
  const animationFrameRef = useRef<number | null>(null);
  const containerWidthRef = useRef(0);
  const { getContainerWidth, scrollToIndex } = useHorizontalScroll();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [images]);

  const { handleMouseMove, handleMouseEnter, handleMouseLeave, zoomStyles } = useImageZoom();

  const handleNext = useCallback(() => {
    if (activeIndex < galleryImages.length - 1) {
      isManualScroll.current = false;
      setActiveIndex((prev) => prev + 1);
    }
  }, [activeIndex, galleryImages.length]);

  const handlePrev = useCallback(() => {
    if (activeIndex > 0) {
      isManualScroll.current = false;
      setActiveIndex((prev) => prev - 1);
    }
  }, [activeIndex]);

  // Sync scroll position when activeIndex changes from thumbnails or buttons
  useEffect(() => {
    if (isManualScroll.current || !containerRef.current) return;

    scrollToIndex(containerRef.current, activeIndex);
  }, [activeIndex, scrollToIndex]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateWidth = () => {
      containerWidthRef.current = getContainerWidth(container);
    };

    updateWidth();
    const resizeObserver = new ResizeObserver(updateWidth);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [getContainerWidth]);

  useEffect(() => {
    return () => {
      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current);
      }

      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Handle manual scroll to update activeIndex
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    isManualScroll.current = true;
    const container = e.currentTarget;

    if (animationFrameRef.current === null) {
      animationFrameRef.current = window.requestAnimationFrame(() => {
        animationFrameRef.current = null;
        const width = containerWidthRef.current;
        if (width === 0) return;

        const newIndex = Math.round(container.scrollLeft / width);
        if (newIndex >= 0 && newIndex < galleryImages.length) {
          setActiveIndex((currentIndex) => (newIndex === currentIndex ? currentIndex : newIndex));
        }
      });
    }

    // Reset manual scroll flag after a short delay
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      isManualScroll.current = false;
    }, 150);
  };

  return (
    <div className="flex flex-col gap-3 relative grow">
      <div
        className="w-full aspect-square bg-white border border-zinc-100 relative group overflow-hidden rounded-xl shrink-0 cursor-zoom-in"
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={() => setIsLightboxOpen(true)}
      >
        <SaleBadge discount={discount} />

        {/* Main Images Slider with CSS Scroll Snapping */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scrollbar-hide scroll-smooth"
        >
          {galleryImages.map((img, idx) => (
            <div
              key={idx}
              className="min-w-full h-full flex items-center justify-center snap-center snap-always shrink-0 relative p-4"
            >
              <div
                className="w-full h-full relative"
                style={
                  idx === activeIndex &&
                  isMounted &&
                  typeof window !== 'undefined' &&
                  window.innerWidth >= 768
                    ? zoomStyles
                    : undefined
                }
              >
                <FallbackImage
                  src={img}
                  blurDataURL={imagePlaceholders?.[img]}
                  alt={`Product detail ${idx}`}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority={idx === 0}
                  className="object-contain pointer-events-none"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows (Desktop Only) */}
        {galleryImages.length > 1 && (
          <div className="hidden md:block">
            {/* Hit Areas */}
            <div
              className="absolute left-0 top-0 bottom-0 w-1/4 z-20 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
            />
            <div
              className="absolute right-0 top-0 bottom-0 w-1/4 z-20 cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
            />
          </div>
        )}

        {/* Indicator (Mobile Only) */}
        {galleryImages.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 md:hidden">
            {galleryImages.map((_, i) => (
              <div
                key={i}
                className={cn(
                  'w-1.5 h-1.5 rounded-full duration-300',
                  i === activeIndex ? 'bg-primary-500 w-4' : 'bg-zinc-300',
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnails */}
      <div
        className={`flex flex-wrap gap-2 ${galleryImages.length > 4 ? 'justify-start' : 'justify-center'}`}
      >
        {galleryImages.map((img, idx) => (
          <button
            type="button"
            key={idx}
            onClick={(e) => {
              e.preventDefault();
              isManualScroll.current = false;
              setActiveIndex(idx);
            }}
            className={`w-16 h-16 border rounded-md overflow-hidden transition-all bg-white p-1 ${activeIndex === idx ? 'border-primary-500 ring-1 ring-primary-500' : 'border-zinc-200 opacity-70 hover:opacity-100 hover:border-zinc-300'}`}
            aria-label={`View product image ${idx + 1}`}
          >
            <FallbackImage
              src={img}
              blurDataURL={imagePlaceholders?.[img]}
              alt={`Thumbnail ${idx}`}
              width={64}
              height={64}
              className="w-full h-full object-contain"
            />
          </button>
        ))}
      </div>

      <ProductLightbox
        images={galleryImages}
        initialIndex={activeIndex}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
      />
    </div>
  );
}
