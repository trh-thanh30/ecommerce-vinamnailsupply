'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

type DeferredHomeSectionProps = {
  children: ReactNode;
  fallback: ReactNode;
  className?: string;
};

const PRELOAD_DISTANCE_PX = 1000;

function isSectionNearViewport(section: HTMLDivElement): boolean {
  const bounds = section.getBoundingClientRect();

  return (
    bounds.top <= window.innerHeight + PRELOAD_DISTANCE_PX && bounds.bottom >= -PRELOAD_DISTANCE_PX
  );
}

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

    if (isSectionNearViewport(section)) {
      setIsNearViewport(true);
      return;
    }

    const revealSection = () => {
      setIsNearViewport(true);
      observer.disconnect();
    };

    const revealSectionIfNearViewport = () => {
      if (isSectionNearViewport(section)) {
        revealSection();
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          revealSection();
        }
      },
      { rootMargin: `${PRELOAD_DISTANCE_PX}px 0px` },
    );

    observer.observe(section);
    window.addEventListener('scroll', revealSectionIfNearViewport, { passive: true });
    window.addEventListener('resize', revealSectionIfNearViewport, { passive: true });

    const fallbackTimer = window.setTimeout(revealSectionIfNearViewport, 750);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('scroll', revealSectionIfNearViewport);
      window.removeEventListener('resize', revealSectionIfNearViewport);
    };
  }, []);

  return (
    <div ref={sectionRef} className={className}>
      {isNearViewport ? children : fallback}
    </div>
  );
}
