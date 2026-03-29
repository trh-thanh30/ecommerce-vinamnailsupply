'use client';
import { useState, useRef, useMemo } from 'react';
import useSlider from '@/app/hooks/useSlider';
import NavigationArrow from '@/app/components/ui/NavigationArrow';
import Image from 'next/image';
import { useMedia } from '@/app/hooks/useMedia';
import { Skeleton } from '@repo/ui/skeleton';
import { type Asset } from '@repo/shared';

const HARDCODED_BANNERS = [
  {
    id: 'default_banner_1',
    desktopImage: '/banner_1.jpg',
    mobileImage: '/mobile_banner_1.jpg',
  },
  {
    id: 'default_banner_2',
    desktopImage: '/banner_2.jpg',
    mobileImage: '/mobile_banner_2.jpg',
  },
  {
    id: 'default_banner_3',
    desktopImage: '/banner_3.jpg',
    mobileImage: '/mobile_banner_3.jpg',
  },
];

export default function HeroSection() {
  const { data: mediaData, isLoading } = useMedia({ type: 'THUMBNAIL', limit: 10 });

  const originalSlides = useMemo(() => {
    // mediaApi.getAssets returns PaginatedResponse<Asset>
    // So mediaData.data contains the actual Asset[] array.
    const assetList = Array.isArray(mediaData?.data) ? mediaData.data : [];

    if (assetList.length === 0) return HARDCODED_BANNERS;

    return assetList.map((asset: Asset) => ({
      id: asset.id,
      desktopImage: asset.url,
      mobileImage: asset.url,
    }));
  }, [mediaData]);
  // Clone slides for infinite loop (used by desktop JS slider)
  const slides = useMemo(() => {
    if (originalSlides.length === 0) return [];
    return [originalSlides[originalSlides.length - 1], ...originalSlides, originalSlides[0]];
  }, [originalSlides]);

  // Desktop JS Slider State
  const {
    activeIndex,
    displayIndex,
    isDragging,
    dragOffset,
    isTransitioning,
    dragHandlers,
    onTransitionEnd,
    nextSlide,
    prevSlide,
    goToSlide,
  } = useSlider({
    totalSlides: Math.max(originalSlides.length, 1),
    autoplayInterval: 5000,
  });

  // Mobile CSS Slider State
  const [mobileActiveIndex, setMobileActiveIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleMobileScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollLeft = e.currentTarget.scrollLeft;
    const width = e.currentTarget.offsetWidth;
    const newIndex = Math.round(scrollLeft / width);
    if (newIndex !== mobileActiveIndex) {
      setMobileActiveIndex(newIndex);
    }
  };

  const scrollToMobileSlide = (index: number) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        left: index * scrollContainerRef.current.offsetWidth,
        behavior: 'smooth',
      });
    }
  };

  if (isLoading) {
    return <Skeleton className="h-100 w-full" />;
  }

  if (originalSlides.length === 0) {
    return null;
  }

  return (
    <section className="relative h-[50vh] md:h-[60vh] lg:h-[calc(100vh-150px)] w-full overflow-hidden group select-none">
      {/* =========================================
          MOBILE VIEW: Native CSS Scroll Snapping
          ========================================= */}
      <div className="md:hidden h-full w-full relative">
        <div
          ref={scrollContainerRef}
          onScroll={handleMobileScroll}
          className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scrollbar-hide scroll-smooth"
        >
          {originalSlides.map((slide, index) => {
            const isFirstSlide = index === 0;
            return (
              <div key={slide.id} className="w-full h-full shrink-0 snap-start relative">
                <div className="absolute inset-0">
                  <Image
                    src={slide.mobileImage}
                    alt="Hero Banner Mobile"
                    fill
                    className="md:hidden object-cover w-full h-full pointer-events-none"
                    priority={isFirstSlide}
                  />
                  <Image
                    src={slide.desktopImage}
                    alt="Hero Banner Decor"
                    fill
                    className="hidden md:block object-cover pointer-events-none"
                    priority={isFirstSlide}
                  />
                </div>
                <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/20" />
              </div>
            );
          })}
        </div>

        {/* Mobile Dots */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2 z-10 bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/30 shadow-sm">
          {originalSlides.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollToMobileSlide(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === mobileActiveIndex
                  ? 'bg-primary-500 w-4'
                  : 'bg-primary-400 hover:bg-primary-500 w-1.5'
              }`}
            />
          ))}
        </div>
      </div>

      {/* =========================================
          DESKTOP VIEW: Infinite JS Slider
          ========================================= */}
      <div
        {...dragHandlers}
        className="hidden md:block h-full w-full relative cursor-grab active:cursor-grabbing touch-pan-y"
      >
        <div
          onTransitionEnd={onTransitionEnd}
          className={`flex h-full will-change-transform ${isTransitioning && !isDragging ? 'transition-transform duration-500 ease-in-out' : ''}`}
          style={{
            transform: `translateX(calc(-${displayIndex * 100}% + ${dragOffset}px))`,
          }}
        >
          {slides.map((slide, index) => {
            // displayIndex 1 is originalSlides[0]. Slides array is [last, 0, 1, ..., last, 0]
            const isInitialSlide = index === 1;
            return (
              <div
                key={`${slide?.id}-${index}`}
                className="w-full h-full shrink-0 relative overflow-hidden"
              >
                <Image
                  src={slide?.desktopImage ?? ''}
                  alt="Banner Image"
                  fill
                  className={`object-cover w-full h-full pointer-events-none transition-transform duration-1000 ease-out ${
                    isTransitioning ? 'scale-102' : 'scale-100'
                  }`}
                  priority={isInitialSlide}
                />
                <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/10" />
              </div>
            );
          })}
        </div>

        {/* Desktop Dots */}
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-3 z-10 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full border border-white/30 shadow-sm">
          {originalSlides.map((_, index) => (
            <button
              key={index}
              onClick={(e) => {
                e.stopPropagation();
                goToSlide(index);
              }}
              onMouseDown={(e) => e.stopPropagation()}
              className={`w-2 h-2 rounded-full transition-all duration-300 cursor-pointer ${
                index === activeIndex ? 'bg-primary-500 w-6' : 'bg-primary-400 hover:bg-primary-500'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        {/* Navigation Arrows */}
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onMouseMove={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
        >
          <NavigationArrow direction="left" onClick={prevSlide} />
          <NavigationArrow direction="right" onClick={nextSlide} />
        </div>
      </div>
    </section>
  );
}
