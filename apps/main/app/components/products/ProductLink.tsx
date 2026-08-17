'use client';

import { cn } from '@/lib/utils';
import Link, { useLinkStatus } from 'next/link';
import type { ComponentProps } from 'react';

type ProductLinkProps = ComponentProps<typeof Link>;

function PendingIndicator() {
  const { pending } = useLinkStatus();

  return (
    <span
      aria-live="polite"
      className={cn(
        'pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/60 opacity-0 backdrop-blur-[1px] transition-opacity duration-150',
        pending && 'opacity-100',
      )}
      style={{ transitionDelay: pending ? '100ms' : '0ms' }}
    >
      <span
        aria-hidden="true"
        className="size-7 animate-spin rounded-full border-2 border-primary-200 border-t-primary-500"
      />
      <span className="sr-only">Loading product details</span>
    </span>
  );
}

export default function ProductLink({ children, className, ...props }: ProductLinkProps) {
  return (
    <Link {...props} className={cn('relative', className)}>
      {children}
      <PendingIndicator />
    </Link>
  );
}
