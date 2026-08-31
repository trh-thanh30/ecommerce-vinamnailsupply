'use client';

import { useNativeSlider } from '@/app/hooks/useNativeSlider';
import Image from 'next/image';

const FEATURES = [
  {
    icon: '/icon/expert.svg',
    title: 'Expert Artistry',
    description: 'Precision-engineered brushes for a streak-free, salon-grade finish every time.',
  },
  {
    icon: '/icon/pure.svg',
    title: 'Pure Hygiene',
    description: '12-free non-toxic formulas that prioritize the health of your natural nail bed.',
  },
  {
    icon: '/icon/luxe.svg',
    title: 'Luxe Comfort',
    description: 'Weightless wear and long-lasting shine that feels as good as it looks.',
  },
];

export default function TrustBar() {
  const { scrollRef, activeIndex, goToSlide, handleManualScroll, touchHandlers } = useNativeSlider({
    itemCount: FEATURES.length,
    interval: 4000,
  });

  const infiniteItems = [FEATURES[FEATURES.length - 1], ...FEATURES, FEATURES[0]].filter(
    Boolean,
  ) as typeof FEATURES;

  return (
    <div className="w-full bg-white md:mt-6 mt-5.5">
      <div className="max-w-7xl mx-auto">
        {/* Desktop Grid */}
        <div className="hidden md:grid grid-cols-3 divide-x divide-primary-100">
          {FEATURES.map(({ icon, title, description }) => (
            <div key={title} className="flex flex-col items-center text-center gap-3 px-6 py-2">
              <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                <Image
                  src={icon}
                  alt={title}
                  width={24}
                  height={24}
                  className="w-6 h-6 object-contain"
                />
              </div>
              <div>
                <h3 className="text-sm font-medium tracking-wider uppercase text-primary-500">
                  {title}
                </h3>
                <p className="text-xs text-secondary-900 mt-1 leading-relaxed max-w-55 mx-auto">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Slider */}
        <div className="md:hidden">
          <div
            ref={scrollRef}
            onScroll={handleManualScroll}
            {...touchHandlers}
            className="scrollbar-hide flex snap-x snap-mandatory gap-0 overflow-x-auto"
          >
            {infiniteItems.map(({ icon, title, description }, index) => (
              <div
                key={`${title}-${index}`}
                className="flex min-w-full shrink-0 snap-center  flex-col items-center gap-3 px-6 text-center"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100">
                  <Image
                    src={icon}
                    alt={title}
                    width={24}
                    height={24}
                    className="h-6 w-6 object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-medium uppercase tracking-wider text-primary-500">
                    {title}
                  </h3>
                  <p className="mx-auto mt-1 max-w-55 text-xs leading-relaxed text-secondary-900">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div
            className="mt-5 flex items-center justify-center"
            role="tablist"
            aria-label="Trust features"
          >
            {FEATURES.map((feature, index) => {
              const isActive = activeIndex === index;

              return (
                <button
                  key={feature.title}
                  type="button"
                  role="tab"
                  aria-label={`Show ${feature.title}`}
                  aria-selected={isActive}
                  onClick={() => goToSlide(index)}
                  className="flex h-8 w-8 items-center justify-center"
                >
                  <span
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isActive ? 'w-5 bg-primary-400' : 'w-1.5 bg-primary-100 hover:bg-primary-200'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
