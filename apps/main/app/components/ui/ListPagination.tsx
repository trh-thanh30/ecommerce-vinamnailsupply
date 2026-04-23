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
  scrollTargetId?: string;
};

function renderPageItems(
  currentPage: number,
  totalPages: number,
  onPageChange: (page: number) => void,
  scrollTargetId?: string,
) {
  const items = [];

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      items.push(
        <PaginationItem key={i}>
          <PaginationLink
            onClick={() => onPageChange(i)}
            isActive={currentPage === i}
            scrollTargetId={scrollTargetId}
          >
            {i}
          </PaginationLink>
        </PaginationItem>,
      );
    } else if (i === currentPage - 2 || i === currentPage + 2) {
      items.push(
        <PaginationItem key={i}>
          <PaginationEllipsis />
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
  scrollTargetId,
}: ListPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary-400">
        Page {currentPage} of {totalPages}
      </p>
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              scrollTargetId={scrollTargetId}
              className={currentPage === 1 ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}
            />
          </PaginationItem>

          {renderPageItems(currentPage, totalPages, onPageChange, scrollTargetId)}

          <PaginationItem>
            <PaginationNext
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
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
