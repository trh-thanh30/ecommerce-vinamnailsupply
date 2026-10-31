'use client';

import RelatedProductsSkeleton from '@/app/components/products/RelatedProductsSkeleton';
import ReviewListSkeleton from '@/app/components/reviews/ReviewListSkeleton';
import type { Product } from '@repo/shared';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

const ReviewList = dynamic(() => import('@/app/components/reviews/ReviewList'), {
  ssr: false,
  loading: () => <ReviewListSkeleton />,
});

const RelatedProducts = dynamic(
  () => import('@/app/(shop)/product-category/components/RelatedProducts'),
  {
    ssr: false,
    loading: () => <RelatedProductsSkeleton />,
  },
);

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
      <ReviewListSkeleton />
    </div>
  );
}

export function DeferredRelatedProducts({ productId }: { productId: string }) {
  const { elementRef, isNearViewport } = useNearViewport();

  if (isNearViewport) return <RelatedProducts productId={productId} />;

  return (
    <div ref={elementRef}>
      <RelatedProductsSkeleton />
    </div>
  );
}
