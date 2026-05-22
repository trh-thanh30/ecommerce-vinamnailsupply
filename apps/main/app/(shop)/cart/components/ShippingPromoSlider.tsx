'use client';

import { shippingApi } from '@/app/api/shipping.api';
import { useQuery } from '@tanstack/react-query';
import { Flower2, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ShippingPromoSliderProps {
  subtotal: number;
  hasNoFreeShippingItems?: boolean;
}

export default function ShippingPromoSlider({
  subtotal,
  hasNoFreeShippingItems = false,
}: ShippingPromoSliderProps) {
  const { data: setting } = useQuery({
    queryKey: ['shipping', 'settings'],
    queryFn: shippingApi.getSetting,
  });
  const isFreeShippingEnabled = setting?.free_shipping_enabled ?? true;
  const freeShippingThreshold = Number(setting?.free_shipping_min_order_value ?? 50);
  const remaining = Math.max(freeShippingThreshold - subtotal, 0);
  const hasUnlockedFreeShipping =
    isFreeShippingEnabled && !hasNoFreeShippingItems && remaining === 0;
  const [activeIndex, setActiveIndex] = useState(0);

  const slides = [
    {
      icon: Truck,
      title: hasUnlockedFreeShipping ? 'Free Shipping Unlocked' : 'Free Shipping Perk',
      description: !isFreeShippingEnabled
        ? 'Free shipping is currently unavailable for basket promotions.'
        : hasNoFreeShippingItems
          ? 'Some selected items are not eligible for free shipping.'
          : hasUnlockedFreeShipping
            ? 'Your basket now qualifies for free UK delivery.'
            : `Add £${remaining.toFixed(2)} more to unlock free UK delivery over £${freeShippingThreshold}.`,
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
      <div className="relative  overflow-hidden ">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide, index) => {
            const Icon = slide.icon;

            return (
              <div key={`${slide.title}-${index}`} className="w-full shrink-0 py-1 mb-6">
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

        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center gap-2">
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
    </div>
  );
}
