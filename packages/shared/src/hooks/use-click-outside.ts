'use client';
import { RefObject, useEffect } from 'react';

/**
 * Hook that alerts clicks outside of the passed ref
 *
 * @param ref Ref of the element to detect clicks outside of
 * @param handler Function to call when a click outside is detected
 */
export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  handler: (event: MouseEvent) => void,
) {
  useEffect(() => {
    const listener = (event: MouseEvent) => {
      // Do nothing if clicking ref's element or descendent elements
      if (!ref.current || ref.current.contains(event.target as Node)) {
        return;
      }
      handler(event);
    };

    document.addEventListener('mousedown', listener);

    return () => {
      document.removeEventListener('mousedown', listener);
    };
  }, [ref, handler]);
}
