'use client';

import { useCallback } from 'react';

type ScrollToOffsetOptions = {
  offset?: number;
  headerSelector?: string;
  behavior?: ScrollBehavior;
};

const DEFAULT_HEADER_SELECTOR = '.sticky.top-0';

export function useScrollToOffset() {
  const getStickyHeaderHeight = useCallback((headerSelector = DEFAULT_HEADER_SELECTOR) => {
    if (typeof document === 'undefined') {
      return 0;
    }

    return document.querySelector(headerSelector)?.getBoundingClientRect().height || 0;
  }, []);

  const scrollToElement = useCallback(
    (element: Element | null | undefined, options: ScrollToOffsetOptions = {}) => {
      if (typeof window === 'undefined' || !element) {
        return;
      }

      const { offset = 0, headerSelector = DEFAULT_HEADER_SELECTOR, behavior = 'smooth' } = options;
      const headerHeight = getStickyHeaderHeight(headerSelector);
      const elementPosition = element.getBoundingClientRect().top + window.scrollY;
      const targetTop = elementPosition - headerHeight - offset;

      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior,
      });
    },
    [getStickyHeaderHeight],
  );

  const scrollToElementById = useCallback(
    (elementId: string, options?: ScrollToOffsetOptions) => {
      if (typeof document === 'undefined') {
        return;
      }

      scrollToElement(document.getElementById(elementId), options);
    },
    [scrollToElement],
  );

  const scrollToRef = useCallback(
    (ref: { current: HTMLElement | null }, options?: ScrollToOffsetOptions) => {
      scrollToElement(ref.current, options);
    },
    [scrollToElement],
  );

  return {
    getStickyHeaderHeight,
    scrollToElement,
    scrollToElementById,
    scrollToRef,
  };
}
