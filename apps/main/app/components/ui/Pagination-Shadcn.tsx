'use client';

import { forwardRef, type ComponentProps, type MouseEventHandler } from 'react';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useScrollToOffset } from '@/app/hooks/useScrollToOffset';

const Pagination = ({ className, ...props }: ComponentProps<'nav'>) => (
  <nav
    role="navigation"
    aria-label="pagination"
    className={cn('mx-auto flex w-full min-w-0 max-w-full justify-center', className)}
    {...props}
  />
);
Pagination.displayName = 'Pagination';

const PaginationContent = forwardRef<HTMLUListElement, ComponentProps<'ul'>>(
  ({ className, ...props }, ref) => (
    <ul
      ref={ref}
      className={cn(
        'flex max-w-full flex-row flex-wrap items-center justify-center gap-1',
        className,
      )}
      {...props}
    />
  ),
);
PaginationContent.displayName = 'PaginationContent';

const PaginationItem = forwardRef<HTMLLIElement, ComponentProps<'li'>>(
  ({ className, ...props }, ref) => <li ref={ref} className={cn('', className)} {...props} />,
);
PaginationItem.displayName = 'PaginationItem';

type PaginationLinkProps = {
  isActive?: boolean;
  size?: 'default' | 'icon' | 'sm' | 'lg';
  scrollOffset?: number;
  scrollBehavior?: ScrollBehavior;
  scrollOnClick?: boolean;
  scrollTargetId?: string;
} & ComponentProps<'button'>;

const PaginationLink = ({
  className,
  isActive,
  size = 'icon',
  onClick,
  disabled,
  scrollOffset = 24,
  scrollBehavior = 'smooth',
  scrollOnClick = true,
  scrollTargetId,
  ...props
}: PaginationLinkProps) => {
  const { scrollToElementById } = useScrollToOffset();

  const handleClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    onClick?.(event);

    if (event.defaultPrevented || disabled || !scrollOnClick) {
      return;
    }

    if (scrollTargetId) {
      scrollToElementById(scrollTargetId, {
        offset: scrollOffset,
        behavior: scrollBehavior,
      });
      return;
    }

    window.scrollTo({
      top: 0,
      behavior: scrollBehavior,
    });
  };

  return (
    <button
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
        isActive
          ? 'border border-primary-400 bg-primary-400 shadow-sm text-white hover:bg-primary-500'
          : 'text-primary-400 hover:bg-primary-50 hover:text-primary-500',
        size === 'icon' ? 'h-9 w-9' : 'h-9 px-4 py-2',
        className,
      )}
      disabled={disabled}
      onClick={handleClick}
      {...props}
    />
  );
};
PaginationLink.displayName = 'PaginationLink';

const PaginationPrevious = ({ className, ...props }: ComponentProps<typeof PaginationLink>) => (
  <PaginationLink
    aria-label="Go to previous page"
    size="default"
    className={cn('h-8 w-8 gap-1 p-0 sm:h-9 sm:w-auto sm:px-4 sm:py-2 sm:pl-2.5', className)}
    {...props}
  >
    <ChevronLeft className="h-4 w-4" />
    <span className="sr-only sm:not-sr-only">Previous</span>
  </PaginationLink>
);
PaginationPrevious.displayName = 'PaginationPrevious';

const PaginationNext = ({ className, ...props }: ComponentProps<typeof PaginationLink>) => (
  <PaginationLink
    aria-label="Go to next page"
    size="default"
    className={cn('h-8 w-8 gap-1 p-0 sm:h-9 sm:w-auto sm:px-4 sm:py-2 sm:pr-2.5', className)}
    {...props}
  >
    <span className="sr-only sm:not-sr-only">Next</span>
    <ChevronRight className="h-4 w-4" />
  </PaginationLink>
);
PaginationNext.displayName = 'PaginationNext';

const PaginationEllipsis = ({ className, ...props }: ComponentProps<'span'>) => (
  <span
    aria-hidden
    className={cn('flex h-9 w-9 items-center justify-center text-primary-400', className)}
    {...props}
  >
    <MoreHorizontal className="h-4 w-4" />
    <span className="sr-only">More pages</span>
  </span>
);
PaginationEllipsis.displayName = 'PaginationEllipsis';

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};
