import { cn } from '@repo/ui/lib/utils';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@repo/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Skeleton } from '@repo/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import { ArrowDown, ArrowUp } from 'lucide-react';
import * as React from 'react';

export interface Column<T> {
  header: string;
  accessorKey?: keyof T | string;
  cell?: (item: T) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  isLoading?: boolean;
  isFetching?: boolean;
  emptyMessage?: string;

  // Sorting
  sortField?: string | null;
  sortOrder?: 'asc' | 'desc' | null;
  onSort?: (field: string) => void;

  // Expansion
  renderSubRow?: (item: T) => React.ReactNode;
  getRowId?: (item: T) => string;

  // Pagination
  currentPage?: number;
  pageSize?: number;
  totalItems?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

export function DataTable<T>({
  data,
  columns,
  isLoading,
  isFetching,
  emptyMessage = 'No results found.',
  sortField,
  sortOrder,
  currentPage = 1,
  pageSize = 10,
  totalItems = 0,
  totalPages = 1,
  onSort,
  onPageChange,
  onPageSizeChange,
  renderSubRow,
  getRowId,
}: DataTableProps<T>) {
  const [expandedRows, setExpandedRows] = React.useState<Set<string>>(new Set());

  const toggleRow = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };
  // Generate sliding window pagination
  const generatePagination = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (currentPage <= 4) {
      return [1, 2, 3, 4, 5, '...', totalPages];
    }
    if (currentPage >= totalPages - 3) {
      return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
  };
  const pages = generatePagination();

  // Determine if we should show skeletons
  const showSkeletons = isLoading && data.length === 0;

  return (
    <div className="flex flex-col h-full gap-4 relative text-nowrap">
      <div className="rounded-md border flex-1 min-h-0 overflow-y-auto relative">
        {/* Progress Bar Loader */}
        <div
          className={cn(
            'absolute top-0 left-0 right-0 h-0.5 bg-primary/20 overflow-hidden z-10 transition-opacity duration-300',
            isFetching ? 'opacity-100' : 'opacity-0',
          )}
        >
          <div className="h-full bg-primary animate-progress-indeterminate origin-left" />
        </div>

        <Table className="border-separate border-spacing-0" wrapperClassName="overflow-visible">
          <TableHeader className="sticky top-0 z-10 bg-background shadow-sm">
            <TableRow>
              {columns.map((column, index) => (
                <TableHead
                  key={index}
                  className={cn(
                    column.sortable &&
                      'cursor-pointer select-none hover:bg-muted/50 transition-colors',
                    column.className,
                  )}
                  onClick={() => column.sortable && onSort?.(column.accessorKey as string)}
                >
                  <div
                    className={cn(
                      'flex items-center gap-2 w-full',
                      column.className?.includes('text-center') && 'justify-center',
                      column.className?.includes('text-right') && 'justify-end',
                    )}
                  >
                    {column.header}
                    {column.sortable && sortField === column.accessorKey && (
                      <span className="text-primary truncate">
                        {sortOrder === 'asc' ? (
                          <ArrowUp className="h-4 w-4" />
                        ) : (
                          <ArrowDown className="h-4 w-4" />
                        )}
                      </span>
                    )}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {showSkeletons ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <TableRow key={i}>
                  {columns.map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-6 w-full max-w-37.5" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              data.map((item, i) => {
                const rowId = getRowId ? getRowId(item) : i.toString();
                const isExpanded = expandedRows.has(rowId);

                return (
                  <React.Fragment key={rowId}>
                    <TableRow
                      data-state={isExpanded ? 'expanded' : 'collapsed'}
                      className={cn(
                        renderSubRow && 'cursor-pointer select-none',
                        isExpanded && 'bg-muted/50',
                      )}
                      onClick={(e) => {
                        const target = e.target as HTMLElement;
                        const isInteractive = !!target.closest(
                          'button, a, input, select, textarea, [role="button"]',
                        );
                        if (isInteractive) return;
                        if (renderSubRow) toggleRow(rowId);
                      }}
                    >
                      {columns.map((column, j) => (
                        <TableCell key={j} className={column.className}>
                          {column.cell
                            ? column.cell(item)
                            : (item[column.accessorKey as keyof T] as React.ReactNode)}
                        </TableCell>
                      ))}
                    </TableRow>
                    {isExpanded && renderSubRow && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30 border-b-0">
                        <TableCell colSpan={columns.length} className="p-0 border-b-0">
                          <div className="animate-in slide-in-from-top-2 duration-200">
                            {renderSubRow(item)}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
            <span>Rows per page:</span>
            <Select
              value={pageSize.toString()}
              onValueChange={(value) => onPageSizeChange?.(Number(value))}
            >
              <SelectTrigger className="h-8 w-17.5">
                <SelectValue placeholder={pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 40, 50].map((size) => (
                  <SelectItem key={size} value={size.toString()}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="ml-4">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, totalItems)} of {totalItems}
            </span>
          </div>

          <Pagination className="w-auto mx-0">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  size={'sm'}
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage > 1) onPageChange?.(currentPage - 1);
                  }}
                  className={currentPage <= 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>

              {pages.map((page, index) => (
                <PaginationItem key={index}>
                  {page === '...' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      className="hover:cursor-pointer"
                      size={'sm'}
                      isActive={page === currentPage}
                      onClick={(e) => {
                        e.preventDefault();
                        onPageChange?.(page as number);
                      }}
                    >
                      {page}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext
                  size={'sm'}
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage < totalPages) onPageChange?.(currentPage + 1);
                  }}
                  className={currentPage >= totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
