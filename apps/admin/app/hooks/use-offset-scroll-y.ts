import { useCallback } from 'react';

type ScrollTarget = HTMLElement | null | undefined;

export function useOffsetScrollY(defaultOffset = 96) {
  return useCallback(
    (target: ScrollTarget, offset = defaultOffset) => {
      if (!target || typeof window === 'undefined') return;

      const scrollParent = getScrollParent(target);
      if (isWindow(scrollParent)) {
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({
          top: Math.max(0, top),
          behavior: 'smooth',
        });
        return;
      }

      const parentRect = scrollParent.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const top = targetRect.top - parentRect.top + scrollParent.scrollTop - offset;
      scrollParent.scrollTo({
        top: Math.max(0, top),
        behavior: 'smooth',
      });
    },
    [defaultOffset],
  );
}

function getScrollParent(target: HTMLElement): HTMLElement | Window {
  let parent = target.parentElement;

  while (parent) {
    const { overflowY } = window.getComputedStyle(parent);
    const canScroll = /(auto|scroll|overlay)/.test(overflowY);

    if (canScroll && parent.scrollHeight > parent.clientHeight) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return window;
}

function isWindow(target: HTMLElement | Window): target is Window {
  return target === window;
}
