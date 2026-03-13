import { useEffect, useRef, useState, useCallback } from 'react';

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
  const isJumping = useRef(false);

  // Auto-slide logic
  useEffect(() => {
    if (!enabled || itemCount <= 1 || isPaused) return;

    const timer = setInterval(() => {
      const container = scrollRef.current;
      if (!container) return;

      const width = container.clientWidth;
      const currentScroll = container.scrollLeft;
      const nextIndex = Math.round(currentScroll / width) + 1;

      container.scrollTo({
        left: nextIndex * width,
        behavior: 'smooth',
      });
    }, interval);

    return () => clearInterval(timer);
  }, [itemCount, interval, enabled, isPaused]);

  // Infinite jump logic using native scroll events
  const handleManualScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container || isJumping.current) return;

    const { scrollLeft, clientWidth } = container;
    if (clientWidth === 0) return;

    // Silent Jump: Nếu chạm tới clone cuối (N+1), nhảy về thật đầu (1)
    if (scrollLeft >= (itemCount + 1) * clientWidth - 5) {
      isJumping.current = true;
      container.scrollTo({ left: clientWidth, behavior: 'auto' });
      // Reset flag sau một frame để cho phép scroll tiếp theo
      requestAnimationFrame(() => {
        isJumping.current = false;
      });
    }
    // Silent Jump: Nếu chạm tới clone đầu (0), nhảy về thật cuối (N)
    else if (scrollLeft <= 5) {
      isJumping.current = true;
      container.scrollTo({ left: itemCount * clientWidth, behavior: 'auto' });
      requestAnimationFrame(() => {
        isJumping.current = false;
      });
    }
  }, [itemCount]);

  // Handle resize to keep scroll position correct
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const handleResize = () => {
      const width = container.clientWidth;
      if (width > 0) {
        // Find current nearest index to re-snap after resize
        const currentIndex = Math.round(container.scrollLeft / width);
        container.scrollTo({ left: currentIndex * width, behavior: 'auto' });
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // Initial position: Start at index 1 (the first real item)
  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      const setInitial = () => {
        if (container.clientWidth > 0) {
          container.scrollTo({ left: container.clientWidth, behavior: 'auto' });
        } else {
          requestAnimationFrame(setInitial);
        }
      };
      setInitial();
    }
  }, []);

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
    handleManualScroll,
    touchHandlers,
  };
}
