import { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SectionDividerProps {
  title: string;
  icon: LucideIcon;
  actionHref?: string;
  actionLabel?: string;
  controls?: ReactNode;
  spacing?: 'default' | 'none';
  containerClassName?: string;
}

export default function SectionDivider({
  title,
  icon: Icon,
  actionHref,
  actionLabel = 'View all',
  controls,
  spacing = 'default',
  containerClassName,
}: SectionDividerProps) {
  return (
    <div className={`w-full ${spacing === 'none' ? '' : 'my-8'}`}>
      <div className={cn('max-w-7xl mx-auto px-4 sm:px-6 lg:px-8', containerClassName)}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          <div className="h-px flex-1 bg-primary-100"></div>
          <div className="flex items-center gap-2 px-3 py-1 border border-primary-100 rounded-full bg-white shadow-xs max-w-[90vw] sm:max-w-none">
            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary-400 shrink-0" />
            <h2 className=" text-xs md:text-sm lg:text-base tracking-[0.12em] sm:tracking-[0.2em] text-primary-400 uppercase font-medium whitespace-nowrap">
              {title}
            </h2>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="h-px min-w-4 flex-1 bg-primary-100"></div>
            {controls}
            {actionHref && (
              <Link
                href={actionHref}
                className="hidden text-xs font-medium uppercase tracking-[0.2em] text-primary-400 transition-colors hover:text-primary-500 sm:block"
              >
                {actionLabel}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
