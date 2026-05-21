'use client';

import { cn } from '@/lib/utils';
import { ArrowUp } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

function getBottomOffsetClass(pathname: string) {
  if (pathname.startsWith('/product/')) {
    return 'bottom-34 md:bottom-28';
  }

  if (pathname.startsWith('/profile')) {
    return 'bottom-24 lg:bottom-6';
  }

  if (pathname.startsWith('/retry-payment')) {
    return 'bottom-18 lg:bottom-6';
  }

  return 'bottom-[calc(2rem+env(safe-area-inset-bottom))]';
}

export default function ScrollToTopButton() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const bottomOffsetClass = getBottomOffsetClass(pathname);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 300);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleClick = () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <button
      type="button"
      aria-label="Scroll to top"
      onClick={handleClick}
      className={cn(
        'group fixed right-6 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full border border-primary-400 bg-primary-400 text-white shadow-[0_14px_35px_-18px_rgba(244,114,182,0.7)] transition-all duration-300 before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-primary-400/30 before:blur-md before:transition-all before:duration-300 hover:-translate-y-1 hover:border-primary-500 hover:bg-primary-500 hover:shadow-[0_18px_40px_-16px_rgba(244,114,182,0.85)] hover:before:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-200 focus-visible:ring-offset-2 active:scale-95 active:border-primary-500 active:bg-primary-500',
        bottomOffsetClass,
        isVisible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
      )}
    >
      <ArrowUp
        size={18}
        strokeWidth={2.5}
        aria-hidden="true"
        className="transition-transform duration-300 group-hover:-translate-y-0.5"
      />
    </button>
  );
}
