'use client';
import useSlider from '@/app/hooks/useSlider';
import NavigationArrow from '@/app/components/ui/NavigationArrow';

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

// Clone slides for infinite loop
const slides = [originalSlides[originalSlides.length - 1], ...originalSlides, originalSlides[0]];

export default function HeroSection() {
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

  return (
    <section
      {...dragHandlers}
      className="relative h-[450px] sm:h-[400px] md:h-[450px] lg:h-[500px] bg-secondary overflow-hidden group cursor-grab active:cursor-grabbing select-none touch-pan-y"
    >
      {/* Slides Wrapper */}
      <div
        onTransitionEnd={onTransitionEnd}
        className={`flex h-full will-change-transform ${isTransitioning && !isDragging ? 'transition-transform duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]' : ''}`}
        style={{
          transform: `translateX(calc(-${displayIndex * 100}% + ${dragOffset}px))`,
        }}
      >
        {slides.map((slide, index) => (
          <div
            key={`${slide?.id}-${index}`}
            className="w-full h-full shrink-0 relative overflow-hidden"
          >
            <picture>
              <source media="(max-width: 767px)" srcSet={slide?.mobileImage} />
              <img
                src={slide?.desktopImage}
                alt=""
                className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-1000 ease-out ${
                  isTransitioning ? 'scale-102' : 'scale-100'
                }`}
              />
            </picture>
            <div className="relative w-full h-full">
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-black/10" />
            </div>
          </div>
        ))}
      </div>

      {/* Slide Indicators (Dots) */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-3 z-10 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full border border-white/30 shadow-sm">
        {originalSlides.map((_, index) => (
          <button
            key={index}
            onClick={(e) => {
              e.stopPropagation();
              goToSlide(index);
            }}
            onMouseDown={(e) => e.stopPropagation()}
            className={`w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
              index === activeIndex ? 'bg-[#FF81C1] w-8' : 'bg-[#FF81C1]/30 hover:bg-[#FF81C1]/60'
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
    </section>
  );
}
