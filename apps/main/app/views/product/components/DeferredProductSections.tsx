'use client';

import { cn } from '@/lib/utils';
import type { Product } from '@repo/shared';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

const ReviewList = dynamic(() => import('@/app/components/reviews/ReviewList'), {
  ssr: false,
  loading: () => <SectionPlaceholder className="min-h-112" label="Loading customer reviews" />,
});

const RelatedProducts = dynamic(
  () => import('@/app/(shop)/product-category/components/RelatedProducts'),
  {
    ssr: false,
    loading: () => <SectionPlaceholder className="min-h-80" label="Loading related products" />,
  },
);

function SectionPlaceholder({ className, label }: { className: string; label: string }) {
  return (
    <div
      aria-label={label}
      aria-live="polite"
      className={cn('flex items-center justify-center border-t border-zinc-100', className)}
    >
      <span
        aria-hidden="true"
        className="size-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-500"
      />
    </div>
  );
}

function useNearViewport(rootMargin = '600px') {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || isNearViewport) return;

    if (!('IntersectionObserver' in window)) {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;

        setIsNearViewport(true);
        observer.disconnect();
      },
      { rootMargin },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [isNearViewport, rootMargin]);

  return { elementRef, isNearViewport };
}

export function DeferredReviewList({ product }: { product: Product }) {
  const { elementRef, isNearViewport } = useNearViewport();

  if (isNearViewport) return <ReviewList product={product} />;

  return (
    <div ref={elementRef}>
      <SectionPlaceholder className="min-h-112" label="Customer reviews load on scroll" />
    </div>
  );
}

export function DeferredRelatedProducts({ productId }: { productId: string }) {
  const { elementRef, isNearViewport } = useNearViewport();

  if (isNearViewport) return <RelatedProducts productId={productId} />;

  return (
    <div ref={elementRef}>
      <SectionPlaceholder className="min-h-80" label="Related products load on scroll" />
    </div>
  );
}
