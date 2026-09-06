import type { ReactNode } from 'react';

type HomeSectionGroupProps = {
  children: ReactNode;
};

type HomeSectionProps = {
  children: ReactNode;
  className?: string;
};

/** Shared vertical rhythm for the homepage's top-level sections. */
export function HomeSectionGroup({ children }: HomeSectionGroupProps) {
  return <div className="space-y-12 pb-12 md:space-y-16 md:pb-16">{children}</div>;
}

/** Shared spacing for content that contains a heading, grid, and CTA. */
export function HomeSection({ children, className = '' }: HomeSectionProps) {
  return <section className={`space-y-8 ${className}`}>{children}</section>;
}
