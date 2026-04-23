'use client';

import { useEffect, useState } from 'react';
import { useIsFetching, useIsMutating } from '@tanstack/react-query';

import { useLoadingStore } from '@/app/store/useLoadingStore';

export default function TopLoadingBar() {
  const storeLoading = useLoadingStore((state) => state.isLoading);
  const activeFetches = useIsFetching();
  const activeMutations = useIsMutating();
  const [isVisible, setIsVisible] = useState(false);

  const isLoading = storeLoading || activeFetches > 0 || activeMutations > 0;

  useEffect(() => {
    if (isLoading) {
      setIsVisible(true);
      return;
    }

    const timeout = window.setTimeout(() => {
      setIsVisible(false);
    }, 180);

    return () => window.clearTimeout(timeout);
  }, [isLoading]);

  if (!isVisible) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-100000 h-1 bg-transparent overflow-hidden pointer-events-none">
      <div className="h-full bg-primary-500 animate-loading-bar w-1/2" />
    </div>
  );
}
