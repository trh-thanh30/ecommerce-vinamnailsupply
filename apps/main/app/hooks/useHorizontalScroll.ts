'use client';

import { useCallback } from 'react';

type ScrollDirection = 'prev' | 'next' | 'left' | 'right';

type ScrollToIndexOptions = {
  behavior?: ScrollBehavior;
};

type ScrollByItemsOptions = {
  direction: ScrollDirection;
  items?: number;
  behavior?: ScrollBehavior;
  itemWidth?: number;
  gap?: number;
};

export function useHorizontalScroll() {
  const getContainerWidth = useCallback((container: HTMLElement | null | undefined) => {
    return container?.clientWidth ?? 0;
  }, []);

  const getNearestIndex = useCallback(
    (container: HTMLElement | null | undefined) => {
      const width = getContainerWidth(container);
      if (width === 0 || !container) {
        return 0;
      }

      return Math.round(container.scrollLeft / width);
    },
    [getContainerWidth],
  );

  const getGap = useCallback((container: HTMLElement | null | undefined) => {
    if (!container || typeof window === 'undefined') {
      return 0;
    }

    const styles = window.getComputedStyle(container);
    return Number.parseFloat(styles.columnGap || styles.gap || '0') || 0;
  }, []);

  const getItemWidth = useCallback(
    (container: HTMLElement | null | undefined) => {
      if (!container) {
        return 0;
      }

      const firstItem = container.firstElementChild as HTMLElement | null;
      return firstItem?.getBoundingClientRect().width ?? getContainerWidth(container);
    },
    [getContainerWidth],
  );

  const getVisibleItemCount = useCallback(
    (container: HTMLElement | null | undefined, itemWidth: number, gap = 0) => {
      const width = getContainerWidth(container);
      if (width === 0) {
        return 0;
      }

      return Math.floor(width / (itemWidth + gap));
    },
    [getContainerWidth],
  );

  const scrollToIndex = useCallback(
    (
      container: HTMLElement | null | undefined,
      index: number,
      options: ScrollToIndexOptions = {},
    ) => {
      const width = getContainerWidth(container);
      if (!container || width === 0) {
        return;
      }

      container.scrollTo({
        left: index * width,
        behavior: options.behavior ?? 'smooth',
      });
    },
    [getContainerWidth],
  );

  const scrollByItems = useCallback(
    (container: HTMLElement | null | undefined, options: ScrollByItemsOptions) => {
      if (!container) {
        return;
      }

      const { direction, items = 1, behavior = 'smooth' } = options;
      const itemWidth = options.itemWidth ?? getItemWidth(container);
      const gap = options.gap ?? getGap(container);
      const scrollAmount = (itemWidth + gap) * items;
      const distance = direction === 'prev' || direction === 'left' ? -scrollAmount : scrollAmount;

      container.scrollBy({
        left: distance,
        behavior,
      });
    },
    [getGap, getItemWidth],
  );

  return {
    getContainerWidth,
    getGap,
    getItemWidth,
    getNearestIndex,
    getVisibleItemCount,
    scrollByItems,
    scrollToIndex,
  };
}
