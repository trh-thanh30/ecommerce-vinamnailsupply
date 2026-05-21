'use client';
import { useCallback, useRef, useState } from 'react';
import { useClickOutside } from './use-click-outside';

export function useDropdown(initialState = false) {
  const [isOpen, setIsOpen] = useState(initialState);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  useClickOutside(dropdownRef, close);

  return {
    isOpen,
    toggle,
    open,
    close,
    dropdownRef,
  };
}
