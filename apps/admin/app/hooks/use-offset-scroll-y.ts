import { useCallback } from 'react';

type ScrollTarget = HTMLElement | null | undefined;

export function useOffsetScrollY(defaultOffset = 96) {
  return useCallback(
    (target: ScrollTarget, offset = defaultOffset) => {
      if (!target || typeof window === 'undefined') return;

      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: 'smooth',
      });
    },
    [defaultOffset],
  );
}
