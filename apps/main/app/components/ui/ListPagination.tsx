'use client';

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';

type ListPaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  scrollBehavior?: ScrollBehavior;
  scrollOnClick?: boolean;
  scrollTargetId?: string;
};

function renderPageItems(
  currentPage: number,
  totalPages: number,
  onPageChange: (page: number) => void,
  scrollTargetId?: string,
  scrollBehavior?: ScrollBehavior,
  scrollOnClick?: boolean,
  compact = false,
) {
  const items = [];
  const compactPages = new Set([1, currentPage, totalPages]);
  if (currentPage <= 3) {
    compactPages.add(2);
    compactPages.add(3);
  } else if (currentPage >= totalPages - 2) {
    compactPages.add(totalPages - 1);
    compactPages.add(totalPages - 2);
  }

  for (let i = 1; i <= totalPages; i++) {
    const showPage = compact
      ? totalPages <= 5 || compactPages.has(i)
      : i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1);
    if (showPage) {
      items.push(
        <PaginationItem key={i}>
          <PaginationLink
            className="h-8 w-8 sm:h-9 sm:w-9"
            onClick={() => onPageChange(i)}
            isActive={currentPage === i}
            scrollBehavior={scrollBehavior}
            scrollOnClick={scrollOnClick}
            scrollTargetId={scrollTargetId}
          >
            {i}
          </PaginationLink>
        </PaginationItem>,
      );
    } else if (
      compact
        ? (i === 2 && currentPage > 2) || (i === totalPages - 1 && currentPage < totalPages - 1)
        : i === currentPage - 2 || i === currentPage + 2
    ) {
      items.push(
        <PaginationItem key={i}>
          <PaginationEllipsis className="h-8 w-6 sm:h-9 sm:w-9" />
        </PaginationItem>,
      );
    }
  }

  return items;
}

export default function ListPagination({
  currentPage,
  totalPages,
  onPageChange,
  scrollBehavior = 'smooth',
  scrollOnClick = true,
  scrollTargetId,
}: ListPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-4">
      <p className="text-xs font-medium uppercase tracking-widest text-primary-400">
        Page {currentPage} of {totalPages}
      </p>
      <Pagination>
        <PaginationContent className="flex-nowrap">
          <PaginationItem className="shrink-0">
            <PaginationPrevious
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              scrollBehavior={scrollBehavior}
              scrollOnClick={scrollOnClick}
              scrollTargetId={scrollTargetId}
              className={currentPage === 1 ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}
            />
          </PaginationItem>

          <PaginationItem className="sm:hidden">
            <ul className="flex items-center justify-center gap-1">
              {renderPageItems(
                currentPage,
                totalPages,
                onPageChange,
                scrollTargetId,
                scrollBehavior,
                scrollOnClick,
                true,
              )}
            </ul>
          </PaginationItem>
          <PaginationItem className="hidden sm:block">
            <ul className="flex items-center justify-center gap-1">
              {renderPageItems(
                currentPage,
                totalPages,
                onPageChange,
                scrollTargetId,
                scrollBehavior,
                scrollOnClick,
              )}
            </ul>
          </PaginationItem>

          <PaginationItem className="shrink-0">
            <PaginationNext
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              scrollBehavior={scrollBehavior}
              scrollOnClick={scrollOnClick}
              scrollTargetId={scrollTargetId}
              className={
                currentPage === totalPages ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
              }
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
