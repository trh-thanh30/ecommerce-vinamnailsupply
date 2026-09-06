'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

type DeferredHomeSectionProps = {
  children: ReactNode;
  fallback: ReactNode;
  className?: string;
};

/** Mounts below-the-fold sections shortly before they enter the viewport. */
export default function DeferredHomeSection({
  children,
  fallback,
  className = '',
}: DeferredHomeSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;

    if (!section || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px 0px' },
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={sectionRef} className={className}>
      {isNearViewport ? children : fallback}
    </div>
  );
}
