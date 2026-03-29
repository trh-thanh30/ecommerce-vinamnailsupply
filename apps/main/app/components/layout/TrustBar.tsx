'use client';

import Image from 'next/image';
import { useNativeSlider } from '@/app/hooks/useNativeSlider';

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
  const { scrollRef, handleManualScroll, touchHandlers } = useNativeSlider({
    itemCount: FEATURES.length,
    interval: 4000,
  });

  const infiniteItems = [FEATURES[FEATURES.length - 1], ...FEATURES, FEATURES[0]].filter(
    Boolean,
  ) as typeof FEATURES;

  return (
    <div className="w-full bg-white">
      <div className="max-w-7xl mx-auto py-8">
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
                <h3 className="text-sm font-semibold tracking-wider uppercase text-primary-500">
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
        <div
          ref={scrollRef}
          onScroll={handleManualScroll}
          {...touchHandlers}
          className="md:hidden flex overflow-x-auto snap-x snap-mandatory scrollbar-hide gap-0"
        >
          {infiniteItems.map(({ icon, title, description }, index) => (
            <div
              key={`${title}-${index}`}
              className="min-w-full snap-center flex flex-col items-center text-center gap-3 px-6 shrink-0"
            >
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
                <h3 className="text-sm font-semibold tracking-wider uppercase text-primary-500">
                  {title}
                </h3>
                <p className="text-xs text-secondary-900 mt-1 leading-relaxed max-w-55 mx-auto">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
