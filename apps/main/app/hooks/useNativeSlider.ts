import { useCallback, useEffect, useRef, useState } from 'react';
import { useHorizontalScroll } from './useHorizontalScroll';

interface UseNativeSliderProps {
  itemCount: number;
  interval?: number;
  enabled?: boolean;
}

export function useNativeSlider({
  itemCount,
  interval = 4000,
  enabled = true,
}: UseNativeSliderProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const isJumping = useRef(false);
  const containerWidthRef = useRef(0);
  const { getContainerWidth } = useHorizontalScroll();

  // Auto-slide logic
  useEffect(() => {
    if (!enabled || itemCount <= 1 || isPaused) return;

    const timer = setInterval(() => {
      const container = scrollRef.current;
      if (!container) return;

      const width = containerWidthRef.current;
      if (width === 0) return;

      const nextIndex = Math.round(container.scrollLeft / width) + 1;
      container.scrollTo({
        left: nextIndex * width,
        behavior: 'smooth',
      });
    }, interval);

    return () => clearInterval(timer);
  }, [enabled, interval, isPaused, itemCount]);

  // Infinite jump logic using native scroll events
  const handleManualScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container || isJumping.current) return;

    const scrollLeft = container.scrollLeft;
    const clientWidth = containerWidthRef.current;
    if (clientWidth === 0) return;

    // Silent Jump: Nếu chạm tới clone cuối (N+1), nhảy về thật đầu (1)
    if (scrollLeft >= (itemCount + 1) * clientWidth - 5) {
      setActiveIndex(0);
      isJumping.current = true;
      container.scrollTo({ left: clientWidth, behavior: 'auto' });
      // Reset flag sau một frame để cho phép scroll tiếp theo
      requestAnimationFrame(() => {
        isJumping.current = false;
      });
    }
    // Silent Jump: Nếu chạm tới clone đầu (0), nhảy về thật cuối (N)
    else if (scrollLeft <= 5) {
      setActiveIndex(itemCount - 1);
      isJumping.current = true;
      container.scrollTo({ left: itemCount * clientWidth, behavior: 'auto' });
      requestAnimationFrame(() => {
        isJumping.current = false;
      });
    } else {
      const renderedIndex = Math.round(scrollLeft / clientWidth);
      setActiveIndex(Math.min(itemCount - 1, Math.max(0, renderedIndex - 1)));
    }
  }, [itemCount]);

  const goToSlide = useCallback(
    (index: number) => {
      const container = scrollRef.current;
      const width = containerWidthRef.current;
      if (!container || width === 0 || index < 0 || index >= itemCount) return;

      setActiveIndex(index);
      container.scrollTo({ left: (index + 1) * width, behavior: 'smooth' });
    },
    [itemCount],
  );

  // Handle resize to keep scroll position correct
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const handleResize = () => {
      const width = getContainerWidth(container);
      containerWidthRef.current = width;
      if (width > 0) {
        // Find current nearest index to re-snap after resize
        const currentIndex = Math.round(container.scrollLeft / width);
        container.scrollTo({ left: currentIndex * width, behavior: 'auto' });
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [getContainerWidth]);

  // Initial position: Start at index 1 (the first real item)
  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      const setInitial = () => {
        const width = getContainerWidth(container);
        containerWidthRef.current = width;
        if (width > 0) {
          container.scrollTo({ left: width, behavior: 'auto' });
        } else {
          requestAnimationFrame(setInitial);
        }
      };
      setInitial();
    }
  }, [getContainerWidth]);

  const touchHandlers = {
    onTouchStart: () => setIsPaused(true),
    onTouchEnd: () => setIsPaused(false),
    onMouseEnter: () => setIsPaused(true),
    onMouseLeave: () => {
      setIsPaused(false);
    },
  };

  return {
    scrollRef,
    activeIndex,
    goToSlide,
    handleManualScroll,
    touchHandlers,
  };
}
