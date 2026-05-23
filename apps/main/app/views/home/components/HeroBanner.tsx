'use client';
import NavigationArrow from '@/app/components/ui/NavigationArrow';
import useSlider from '@/app/hooks/useSlider';
import { useHorizontalScroll } from '@/app/hooks/useHorizontalScroll';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_HERO_BANNERS } from '@repo/shared';
import { Skeleton } from '@repo/ui/skeleton';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import useLoadedImages from './useLoadedImages';

export default function HeroSection() {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting();
  const [isCarouselReady, setIsCarouselReady] = useState(false);

  const heroBanners = useMemo(() => {
    const savedBanners = storefrontSetting?.hero_banners ?? [];
    return savedBanners.length ? savedBanners : DEFAULT_STOREFRONT_HERO_BANNERS;
  }, [storefrontSetting]);

  const desktopSlides = useMemo(() => {
    return heroBanners
      .filter((banner) => banner.is_active && banner.desktop_image_url)
      .map((banner, index) => ({
        id: banner.id || `desktop_banner_${index + 1}`,
        desktopImage: banner.desktop_image_url,
        altText: banner.alt_text || `Storefront banner ${index + 1}`,
      }));
  }, [heroBanners]);

  const mobileSlides = useMemo(() => {
    return heroBanners
      .filter((banner) => banner.is_active && banner.mobile_image_url)
      .map((banner, index) => ({
        id: banner.id || `mobile_banner_${index + 1}`,
        mobileImage: banner.mobile_image_url,
        altText: banner.alt_text || `Storefront banner ${index + 1}`,
      }));
  }, [heroBanners]);

  // Clone slides for infinite loop (used by desktop JS slider)
  const slides = useMemo(() => {
    if (desktopSlides.length === 0) return [];
    return [desktopSlides[desktopSlides.length - 1], ...desktopSlides, desktopSlides[0]];
  }, [desktopSlides]);

  const desktopImageUrls = useMemo(
    () => desktopSlides.map((slide) => slide.desktopImage),
    [desktopSlides],
  );
  const { isLoaded: isDesktopCarouselLoaded, handleImageLoad: handleDesktopImageLoad } =
    useLoadedImages(desktopImageUrls);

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
    totalSlides: Math.max(desktopSlides.length, 1),
    autoplayInterval: 5000,
    enabled: isCarouselReady && isDesktopCarouselLoaded,
  });

  // Mobile CSS Slider State
  const [mobileActiveIndex, setMobileActiveIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { getNearestIndex, scrollToIndex } = useHorizontalScroll();

  const handleMobileScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const newIndex = getNearestIndex(e.currentTarget);
    if (newIndex !== mobileActiveIndex) {
      setMobileActiveIndex(newIndex);
    }
  };

  const scrollToMobileSlide = (index: number) => {
    scrollToIndex(scrollContainerRef.current, index);
  };

  useEffect(() => {
    const scheduleCarousel = () => setIsCarouselReady(true);

    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(scheduleCarousel, { timeout: 1500 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timeoutId = setTimeout(scheduleCarousel, 800);
    return () => clearTimeout(timeoutId);
  }, []);

  if (isLoading) {
    return <Skeleton className="h-100 w-full" />;
  }

  if (desktopSlides.length === 0 && mobileSlides.length === 0) {
    return null;
  }

  return (
    <section
      className={`relative h-[50vh] w-full overflow-hidden group select-none md:h-[60vh] lg:h-[calc(100vh-150px)] ${
        desktopSlides.length === 0 ? 'md:hidden' : ''
      } ${mobileSlides.length === 0 ? 'hidden md:block' : ''}`}
    >
      {/* =========================================
          MOBILE VIEW: Native CSS Scroll Snapping
          ========================================= */}
      {mobileSlides.length > 0 && (
        <div className="md:hidden h-full w-full relative">
          {!isCarouselReady ? (
            <div className="absolute inset-0">
              <Image
                src={mobileSlides[0]?.mobileImage ?? ''}
                alt={mobileSlides[0]?.altText ?? 'Storefront banner'}
                fill
                className="object-cover pointer-events-none"
                priority
                quality={75}
                sizes="100vw"
              />
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/20" />
            </div>
          ) : (
            <>
              <div
                ref={scrollContainerRef}
                onScroll={handleMobileScroll}
                className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scrollbar-hide scroll-smooth"
              >
                {mobileSlides.map((slide, index) => {
                  const isFirstSlide = index === 0;
                  return (
                    <div key={slide.id} className="w-full h-full shrink-0 snap-start relative">
                      <div className="absolute inset-0">
                        <Image
                          src={slide.mobileImage}
                          alt={slide.altText}
                          fill
                          className="md:hidden object-cover w-full h-full pointer-events-none"
                          priority={isFirstSlide}
                          quality={75}
                          sizes="100vw"
                        />
                      </div>
                      <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/20" />
                    </div>
                  );
                })}
              </div>

              {/* Mobile Dots */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2 z-10 bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/30 shadow-sm">
                {mobileSlides.map((_, index) => (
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
            </>
          )}
        </div>
      )}

      {/* =========================================
          DESKTOP VIEW: Infinite JS Slider
          ========================================= */}
      {desktopSlides.length > 0 && (
        <div
          {...dragHandlers}
          className={`hidden md:block h-full w-full relative touch-pan-y ${
            isDesktopCarouselLoaded ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
          }`}
        >
          {!isCarouselReady ? (
            <div className="absolute inset-0 overflow-hidden">
              <Image
                src={desktopSlides[0]?.desktopImage ?? ''}
                alt={desktopSlides[0]?.altText ?? 'Storefront banner'}
                fill
                className="object-cover pointer-events-none"
                priority
                quality={75}
                sizes="100vw"
              />
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/10" />
            </div>
          ) : (
            <>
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
                        alt={slide?.altText ?? 'Storefront banner'}
                        fill
                        className={`object-cover w-full h-full pointer-events-none transition-transform duration-1000 ease-out ${
                          isTransitioning ? 'scale-102' : 'scale-100'
                        }`}
                        priority={isInitialSlide}
                        quality={75}
                        sizes="100vw"
                        onLoad={() => handleDesktopImageLoad(slide?.desktopImage)}
                      />
                      <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/10" />
                    </div>
                  );
                })}
              </div>

              {/* Desktop Dots */}
              {isDesktopCarouselLoaded && (
                <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-3 z-10 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full border border-white/30 shadow-sm">
                  {desktopSlides.map((_, index) => (
                    <button
                      key={index}
                      onClick={(e) => {
                        e.stopPropagation();
                        goToSlide(index);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      className={`w-2 h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        index === activeIndex
                          ? 'bg-primary-500 w-6'
                          : 'bg-primary-400 hover:bg-primary-500'
                      }`}
                      aria-label={`Go to slide ${index + 1}`}
                    />
                  ))}
                </div>
              )}

              {/* Navigation Arrows */}
              {isDesktopCarouselLoaded && (
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  onMouseMove={(e) => e.stopPropagation()}
                  onMouseUp={(e) => e.stopPropagation()}
                >
                  <NavigationArrow direction="left" onClick={prevSlide} />
                  <NavigationArrow direction="right" onClick={nextSlide} />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
