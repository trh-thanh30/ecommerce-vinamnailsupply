'use client';
import NavigationArrow from '@/app/components/ui/NavigationArrow';
import { useHorizontalScroll } from '@/app/hooks/useHorizontalScroll';
import useLoadedImages from '@/app/hooks/useLoadedImages';
import useSlider from '@/app/hooks/useSlider';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_HERO_BANNERS, type StorefrontSetting } from '@repo/shared';
import Image, { getImageProps } from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import HeroBannerSkeleton from './HeroBannerSkeleton';

export default function HeroSection({
  initialStorefrontSetting,
}: {
  initialStorefrontSetting?: StorefrontSetting;
}) {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting(initialStorefrontSetting);
  const [isCarouselReady, setIsCarouselReady] = useState(false);
  const [isFirstDesktopImageLoaded, setIsFirstDesktopImageLoaded] = useState(false);

  const heroBanners = useMemo(() => {
    if (isLoading) return [];

    const savedBanners = storefrontSetting?.hero_banners ?? [];
    return savedBanners.length ? savedBanners : DEFAULT_STOREFRONT_HERO_BANNERS;
  }, [isLoading, storefrontSetting]);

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

  const firstDesktopSlide = desktopSlides[0];
  const firstMobileSlide = mobileSlides[0];
  const canMountDesktopCarousel = isCarouselReady && isFirstDesktopImageLoaded;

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
    enabled: canMountDesktopCarousel && isDesktopCarouselLoaded,
  });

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
    setMobileActiveIndex(index);
    scrollToIndex(scrollContainerRef.current, index);
  };

  useEffect(() => {
    const scheduleCarousel = () => setIsCarouselReady(true);

    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(scheduleCarousel, { timeout: 1500 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timeoutId = (window as Window).setTimeout(scheduleCarousel, 800);
    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    setIsFirstDesktopImageLoaded(false);
  }, [firstDesktopSlide?.desktopImage]);

  useEffect(() => {
    setMobileActiveIndex(0);
    scrollContainerRef.current?.scrollTo({ left: 0 });
  }, [mobileSlides]);

  if (isLoading) {
    return (
      <section className="group relative aspect-square h-auto w-full select-none overflow-hidden bg-zinc-100 md:aspect-auto md:h-[60vh] lg:h-[calc(100vh-150px)]">
        <HeroBannerSkeleton />
      </section>
    );
  }

  if (desktopSlides.length === 0 && mobileSlides.length === 0) {
    return null;
  }

  const mobileHeroProps = firstMobileSlide
    ? getImageProps({
        src: firstMobileSlide.mobileImage,
        alt: firstMobileSlide.altText,
        fill: true,
        quality: 75,
        sizes: '100vw',
        loading: 'eager',
        fetchPriority: 'high',
      }).props
    : null;
  const desktopHeroProps = firstDesktopSlide
    ? getImageProps({
        src: firstDesktopSlide.desktopImage,
        alt: firstDesktopSlide.altText,
        fill: true,
        quality: 75,
        sizes: '100vw',
        loading: 'eager',
        fetchPriority: 'high',
      }).props
    : null;
  const fallbackHeroProps = desktopHeroProps ?? mobileHeroProps;
  const isInitialDesktopReady = !firstDesktopSlide || isFirstDesktopImageLoaded;
  const showInitialHero = !isCarouselReady || !isInitialDesktopReady;

  return (
    <section
      className={`group relative aspect-square h-auto w-full select-none overflow-hidden bg-zinc-100 md:aspect-auto md:h-[60vh] lg:h-[calc(100vh-150px)] ${
        desktopSlides.length === 0 ? 'md:hidden' : ''
      } ${mobileSlides.length === 0 ? 'hidden md:block' : ''}`}
    >
      {fallbackHeroProps && showInitialHero && (
        <picture className="absolute inset-0">
          {mobileHeroProps?.srcSet && desktopHeroProps && (
            <source media="(max-width: 767px)" srcSet={mobileHeroProps.srcSet} />
          )}
          <img
            {...fallbackHeroProps}
            alt={fallbackHeroProps.alt}
            className="object-cover pointer-events-none"
            onLoad={() => {
              setIsFirstDesktopImageLoaded(true);
            }}
          />
          <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/20 md:to-black/10" />
        </picture>
      )}

      {firstMobileSlide && (
        <div className="relative h-full w-full md:hidden">
          <div
            ref={scrollContainerRef}
            onScroll={handleMobileScroll}
            className="scrollbar-hide flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
          >
            {mobileSlides.map((slide, index) => {
              const shouldRenderImage = index === 0 || Math.abs(index - mobileActiveIndex) <= 1;

              return (
                <div
                  key={slide.id}
                  className="relative h-full w-full shrink-0 snap-start overflow-hidden bg-zinc-100"
                >
                  {shouldRenderImage && (
                    <div className="absolute inset-0">
                      <Image
                        src={slide.mobileImage}
                        alt={slide.altText}
                        fill
                        className="pointer-events-none h-full w-full object-cover md:hidden"
                        loading={index === 0 ? 'eager' : 'lazy'}
                        priority={index === 0}
                        quality={75}
                        sizes="100vw"
                      />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/20" />
                </div>
              );
            })}
          </div>

          {mobileSlides.length > 1 && (
            <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-2 rounded-full border border-white/40 bg-white/40 px-3 py-1.5 shadow-sm backdrop-blur-md">
              {mobileSlides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => scrollToMobileSlide(index)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === mobileActiveIndex
                      ? 'w-4 bg-primary-500'
                      : 'w-1.5 bg-primary-400 hover:bg-primary-500'
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={index === mobileActiveIndex ? 'true' : undefined}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {firstDesktopSlide && (
        <div
          {...dragHandlers}
          className={`hidden md:block h-full w-full relative touch-pan-y ${
            canMountDesktopCarousel && isDesktopCarouselLoaded
              ? 'cursor-grab active:cursor-grabbing'
              : 'cursor-default'
          }`}
        >
          {canMountDesktopCarousel && (
            <>
              <div
                onTransitionEnd={onTransitionEnd}
                className={`flex h-full will-change-transform ${
                  isTransitioning && !isDragging
                    ? 'transition-transform duration-500 ease-in-out'
                    : ''
                }`}
                style={{
                  transform: `translateX(calc(-${displayIndex * 100}% + ${dragOffset}px))`,
                }}
              >
                {slides.map((slide, index) => {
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
                        loading="lazy"
                        quality={75}
                        sizes="100vw"
                        onLoad={() => handleDesktopImageLoad(slide?.desktopImage)}
                      />
                      <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/10" />
                    </div>
                  );
                })}
              </div>

              {isDesktopCarouselLoaded && (
                <>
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

                  <div
                    onMouseDown={(e) => e.stopPropagation()}
                    onMouseMove={(e) => e.stopPropagation()}
                    onMouseUp={(e) => e.stopPropagation()}
                  >
                    <NavigationArrow direction="left" onClick={prevSlide} />
                    <NavigationArrow direction="right" onClick={nextSlide} />
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
