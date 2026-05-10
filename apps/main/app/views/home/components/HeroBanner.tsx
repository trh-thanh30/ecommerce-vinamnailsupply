'use client';
import NavigationArrow from '@/app/components/ui/NavigationArrow';
import useSlider from '@/app/hooks/useSlider';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_HERO_BANNERS } from '@repo/shared';
import { Skeleton } from '@repo/ui/skeleton';
import Image from 'next/image';
import { useMemo, useRef, useState } from 'react';

export default function HeroSection() {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting();

  const savedBannerSlots = useMemo(() => {
    const savedBanners = storefrontSetting?.hero_banners ?? [];

    return savedBanners.map((banner, index) => {
      const defaultBanner = DEFAULT_STOREFRONT_HERO_BANNERS[index];
      const desktopImage =
        banner.desktop_image_url && banner.desktop_image_url !== defaultBanner?.desktop_image_url
          ? banner.desktop_image_url
          : '';
      const mobileImage =
        banner.mobile_image_url && banner.mobile_image_url !== defaultBanner?.mobile_image_url
          ? banner.mobile_image_url
          : '';

      return {
        id: banner.id || defaultBanner?.id || `banner_${index + 1}`,
        desktopImage,
        mobileImage,
        altText: banner.alt_text || defaultBanner?.alt_text || `Storefront banner ${index + 1}`,
        isActive: banner.is_active !== false,
      };
    });
  }, [storefrontSetting]);

  const hasUploadedBanners = useMemo(
    () =>
      savedBannerSlots.some(
        (banner) => banner.isActive && (banner.desktopImage || banner.mobileImage),
      ),
    [savedBannerSlots],
  );

  const desktopSlides = useMemo(() => {
    if (!hasUploadedBanners) {
      return DEFAULT_STOREFRONT_HERO_BANNERS.filter(
        (banner) => banner.is_active && banner.desktop_image_url,
      ).map((banner, index) => ({
        id: banner.id || `desktop_banner_${index + 1}`,
        desktopImage: banner.desktop_image_url,
        altText: banner.alt_text || `Storefront banner ${index + 1}`,
      }));
    }

    return savedBannerSlots
      .filter((banner) => banner.isActive && banner.desktopImage)
      .map((banner) => ({
        id: banner.id,
        desktopImage: banner.desktopImage,
        altText: banner.altText,
      }));
  }, [hasUploadedBanners, savedBannerSlots]);

  const mobileSlides = useMemo(() => {
    if (!hasUploadedBanners) {
      return DEFAULT_STOREFRONT_HERO_BANNERS.filter(
        (banner) => banner.is_active && banner.mobile_image_url,
      ).map((banner, index) => ({
        id: banner.id || `mobile_banner_${index + 1}`,
        mobileImage: banner.mobile_image_url,
        altText: banner.alt_text || `Storefront banner ${index + 1}`,
      }));
    }

    return savedBannerSlots
      .filter((banner) => banner.isActive && banner.mobileImage)
      .map((banner) => ({
        id: banner.id,
        mobileImage: banner.mobileImage,
        altText: banner.altText,
      }));
  }, [hasUploadedBanners, savedBannerSlots]);

  // Clone slides for infinite loop (used by desktop JS slider)
  const slides = useMemo(() => {
    if (desktopSlides.length === 0) return [];
    return [desktopSlides[desktopSlides.length - 1], ...desktopSlides, desktopSlides[0]];
  }, [desktopSlides]);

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
        </div>
      )}

      {/* =========================================
          DESKTOP VIEW: Infinite JS Slider
          ========================================= */}
      {desktopSlides.length > 0 && (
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
                    alt={slide?.altText ?? 'Storefront banner'}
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
      )}
    </section>
  );
}
