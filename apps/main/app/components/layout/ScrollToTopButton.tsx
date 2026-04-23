'use client';

import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function ScrollToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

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
      className={`group fixed bottom-6 right-6 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full border border-primary-400 bg-primary-400 text-white shadow-[0_14px_35px_-18px_rgba(244,114,182,0.7)] before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-primary-400/30 before:blur-md before:transition-all before:duration-300 transition-all duration-300 hover:-translate-y-1 hover:border-primary-500 hover:bg-primary-500 hover:shadow-[0_18px_40px_-16px_rgba(244,114,182,0.85)] hover:before:scale-110 active:scale-95 active:border-primary-500 active:bg-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-200 focus-visible:ring-offset-2 ${
        isVisible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
      }`}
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
