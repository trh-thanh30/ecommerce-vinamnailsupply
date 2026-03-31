'use client';
import { useLoadingStore } from '@/app/store/useLoadingStore';

export default function TopLoadingBar() {
  const isLoading = useLoadingStore((state) => state.isLoading);

  if (!isLoading) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-100000 h-1 bg-transparent overflow-hidden pointer-events-none">
      <div className="h-full bg-primary-500 animate-loading-bar w-1/2" />
    </div>
  );
}
