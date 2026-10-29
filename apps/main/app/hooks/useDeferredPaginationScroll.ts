'use client';

import { useCallback, useEffect, useRef } from 'react';

import { useScrollToOffset } from '@/app/hooks/useScrollToOffset';

type UseDeferredPaginationScrollOptions = {
  currentPage: number;
  isFetching: boolean;
  onPageChange: (page: number) => void;
  targetId: string;
};

export function useDeferredPaginationScroll({
  currentPage,
  isFetching,
  onPageChange,
  targetId,
}: UseDeferredPaginationScrollOptions) {
  const pendingPageRef = useRef<number | null>(null);
  const { scrollToElementById } = useScrollToOffset();

  const handlePageChange = useCallback(
    (page: number) => {
      if (page === currentPage) {
        return;
      }

      pendingPageRef.current = page;
      onPageChange(page);
    },
    [currentPage, onPageChange],
  );

  useEffect(() => {
    if (isFetching || pendingPageRef.current !== currentPage) {
      return;
    }

    pendingPageRef.current = null;
    const animationFrame = window.requestAnimationFrame(() => {
      scrollToElementById(targetId, { offset: 24, behavior: 'smooth' });
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [currentPage, isFetching, scrollToElementById, targetId]);

  return handlePageChange;
}
