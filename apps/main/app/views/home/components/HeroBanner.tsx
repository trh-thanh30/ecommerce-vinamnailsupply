'use client';
import { useState, useRef } from 'react';
import useSlider from '@/app/hooks/useSlider';
import NavigationArrow from '@/app/components/ui/NavigationArrow';
import Image from 'next/image';

const originalSlides = [
  {
    id: 1,
    desktopImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/11/raise-desktop-new-1400x445.jpg',
    mobileImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/11/raise-mobile-new.jpg',
  },
  {
    id: 2,
    desktopImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/08/Nail-Drill-95-1400x445.jpg',
    mobileImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/10/acrylic-powder-mob.jpg', // Placeholder based on naming pattern
  },
  {
    id: 3,
    desktopImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/10/Acrylic-Powder-desktop-1400x445.jpg',
    mobileImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2025/03/OPI-gel-mob.jpg',
  },
];

// Clone slides for infinite loop (used by desktop JS slider)
const slides = [originalSlides[originalSlides.length - 1], ...originalSlides, originalSlides[0]];

export default function HeroSection() {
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
    totalSlides: originalSlides.length,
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

  return (
    <section className="relative h-[300px] md:h-[450px] bg-[#fcead8] overflow-hidden group select-none">
      {/* =========================================
          MOBILE VIEW: Native CSS Scroll Snapping
          ========================================= */}
      <div className="md:hidden h-full w-full relative">
        <div
          ref={scrollContainerRef}
          onScroll={handleMobileScroll}
          className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scrollbar-hide scroll-smooth"
        >
          {originalSlides.map((slide) => (
            <div key={slide.id} className="w-full h-full shrink-0 snap-start relative">
              <div className="absolute inset-0">
                <Image
                  src={slide.mobileImage}
                  alt="Hero Banner Mobile"
                  fill
                  className="md:hidden object-cover pointer-events-none"
                  priority
                />
                <Image
                  src={slide.desktopImage}
                  alt="Hero Banner Decor"
                  fill
                  className="hidden md:block object-cover pointer-events-none"
                  priority
                />
              </div>
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/20" />
            </div>
          ))}
        </div>

        {/* Mobile Dots - Minimal & Refined */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-1.5 z-10 bg-black/15 backdrop-blur-md px-3 py-1.5 rounded-full">
          {originalSlides.map((_, index) => (
            <button
              key={index}
              onClick={() => scrollToMobileSlide(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === mobileActiveIndex ? 'bg-white w-4' : 'bg-white/50 w-1.5 hover:bg-white/80'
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
          {slides.map((slide, index) => (
            <div
              key={`${slide?.id}-${index}`}
              className="w-full h-full shrink-0 relative overflow-hidden"
            >
              <Image
                src={slide?.desktopImage ?? ''}
                alt="Banner Image"
                fill
                className={`object-cover pointer-events-none transition-transform duration-1000 ease-out ${
                  isTransitioning ? 'scale-102' : 'scale-100'
                }`}
                priority
              />
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/10" />
            </div>
          ))}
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
                index === activeIndex ? 'bg-emerald w-6' : 'bg-emerald/30 hover:bg-emerald/60'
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
