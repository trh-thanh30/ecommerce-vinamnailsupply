import React from 'react';
import {
  PaginationItem,
  PaginationLink,
  PaginationEllipsis,
} from '@/app/components/ui/Pagination-Shadcn';

export const renderPaginationItems = (
  currentPage: number,
  totalPages: number,
  setCurrentPage: (page: number) => void,
) => {
  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      pages.push(
        <PaginationItem key={i}>
          <PaginationLink
            onClick={() => setCurrentPage(i)}
            isActive={currentPage === i}
            className="cursor-pointer"
          >
            {i}
          </PaginationLink>
        </PaginationItem>,
      );
    } else if (i === currentPage - 2 || i === currentPage + 2) {
      pages.push(
        <PaginationItem key={i}>
          <PaginationEllipsis />
        </PaginationItem>,
      );
    }
  }
  return pages;
};
