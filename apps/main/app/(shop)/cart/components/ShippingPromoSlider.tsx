'use client';

import { useEffect, useState } from 'react';
import { Flower2, ShieldCheck, Truck } from 'lucide-react';

interface ShippingPromoSliderProps {
  subtotal: number;
}

const FREE_SHIPPING_THRESHOLD = 50;

export default function ShippingPromoSlider({ subtotal }: ShippingPromoSliderProps) {
  const remaining = Math.max(FREE_SHIPPING_THRESHOLD - subtotal, 0);
  const hasUnlockedFreeShipping = remaining === 0;
  const [activeIndex, setActiveIndex] = useState(0);

  const slides = [
    {
      icon: Truck,
      title: hasUnlockedFreeShipping ? 'Free Shipping Unlocked' : 'Free Shipping Perk',
      description: hasUnlockedFreeShipping
        ? 'Your basket now qualifies for free UK delivery.'
        : `Add £${remaining.toFixed(2)} more to unlock free UK delivery over £${FREE_SHIPPING_THRESHOLD}.`,
    },
    {
      icon: ShieldCheck,
      title: 'Protected Packing',
      description: 'Every order is packed carefully to keep bottles and tools safe in transit.',
    },
    {
      icon: Flower2,
      title: 'Salon-Ready Picks',
      description: 'Build your basket with a few more essentials before heading to checkout.',
    },
  ];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 3200);

    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <div className="mt-6 border-t border-zinc-100 pt-5">
      <div className="relative min-h-28 overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide, index) => {
            const Icon = slide.icon;

            return (
              <div key={`${slide.title}-${index}`} className="w-full shrink-0 py-1">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-400">
                    <Icon size={18} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-400">
                      {slide.title}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-zinc-500">{slide.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        {slides.map((_, index) => (
          <span
            key={index}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === activeIndex ? 'w-5 bg-primary-400' : 'w-1.5 bg-primary-200'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
