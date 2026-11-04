import { Table, TableCell } from '@/app/components/data-table/Table';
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
import { TableBody, TableHead, TableHeader, TableRow } from '@repo/ui/table';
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
  renderMobileCard?: (item: T, index: number) => React.ReactNode;
  mobileCardSkeleton?: React.ReactNode;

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
  renderMobileCard,
  mobileCardSkeleton,
  sortField,
  sortOrder,
  currentPage = 1,
  pageSize = 10,
  totalItems = 0,
  totalPages = 1,
  onPageChange,
  onPageSizeChange,
  renderSubRow,
  getRowId,
}: DataTableProps<T>) {
  const [expandedRows, setExpandedRows] = React.useState<Set<string>>(new Set());
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  const scrollToTableTop = React.useCallback(() => {
    const tableRoot = rootRef.current;
    tableRoot?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, []);

  const handlePageChange = React.useCallback(
    (page: number) => {
      onPageChange?.(page);
      window.requestAnimationFrame(scrollToTableTop);
    },
    [onPageChange, scrollToTableTop],
  );

  const handlePageSizeChange = React.useCallback(
    (size: number) => {
      onPageSizeChange?.(size);
      window.requestAnimationFrame(scrollToTableTop);
    },
    [onPageSizeChange, scrollToTableTop],
  );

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
    <div ref={rootRef} className="relative flex min-w-0 flex-col gap-4 md:h-full">
      {renderMobileCard && (
        <div className="space-y-3 md:hidden">
          {showSkeletons ? (
            Array.from({ length: pageSize }).map((_, i) => (
              <React.Fragment key={i}>
                {mobileCardSkeleton ?? (
                  <div className="rounded-xl border border-border/70 bg-background p-4">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="mt-3 h-4 w-24" />
                    <Skeleton className="mt-3 h-10 w-full" />
                  </div>
                )}
              </React.Fragment>
            ))
          ) : data.length === 0 ? (
            <div className="flex min-h-40 items-center justify-center rounded-md border text-center text-sm text-muted-foreground">
              {emptyMessage}
            </div>
          ) : (
            data.map((item, index) => (
              <React.Fragment key={getRowId ? getRowId(item) : index.toString()}>
                {renderMobileCard(item, index)}
              </React.Fragment>
            ))
          )}
        </div>
      )}

      <div
        className={cn(
          'relative min-w-0 overflow-x-auto overflow-y-auto rounded-md border border-slate-200 dark:border-slate-800 md:flex-1 md:min-h-0 md:max-h-144',
          renderMobileCard && 'hidden md:flex',
        )}
      >
        {/* Progress Bar Loader */}
        <div
          className={cn(
            'absolute top-0 left-0 right-0 h-0.5 bg-muted overflow-hidden z-10 transition-opacity duration-300',
            isFetching ? 'opacity-100' : 'opacity-0',
          )}
        >
          <div className="h-full bg-primary animate-progress-indeterminate origin-left" />
        </div>

        <Table
          className="w-max min-w-full table-auto border-collapse"
          wrapperClassName="overflow-visible"
        >
          <TableHeader className="bg-background">
            <TableRow>
              {columns.map((column, index) => {
                return (
                  <TableHead
                    key={index}
                    className={cn(
                      'sticky top-0 z-10 h-11 px-3 text-xs font-medium uppercase bg-background border-b border-slate-200 dark:border-slate-800',
                      column.className,
                    )}
                  >
                    <div
                      className={cn(
                        'flex items-center gap-1.5 w-full',
                        column.className?.includes('text-center') && 'justify-center',
                        column.className?.includes('text-right') && 'justify-end',
                      )}
                    >
                      <span>{column.header}</span>

                      {column.sortable && sortField === column.accessorKey && (
                        <span className="text-primary">
                          {sortOrder === 'asc' ? (
                            <ArrowUp className="h-4 w-4" />
                          ) : (
                            <ArrowDown className="h-4 w-4" />
                          )}
                        </span>
                      )}
                    </div>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {showSkeletons ? (
              Array.from({ length: pageSize }).map((_, i) => (
                <TableRow key={i}>
                  {columns.map((_, j) => (
                    <TableCell
                      key={j}
                      className="px-3 py-3 whitespace-nowrap border-b border-slate-200 dark:border-slate-800"
                    >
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
                          'button, a, input, select, textarea, [role="button"], [data-confirm-dialog-trigger="true"], [data-confirm-dialog-content="true"], [role="dialog"], [role="alertdialog"]',
                        );
                        if (isInteractive) return;
                        if (renderSubRow) toggleRow(rowId);
                      }}
                    >
                      {columns.map((column, j) => (
                        <TableCell
                          key={j}
                          className={cn(
                            'px-3 py-3 whitespace-nowrap border-b border-slate-200 dark:border-slate-800',
                            column.className,
                          )}
                        >
                          {column.cell
                            ? column.cell(item)
                            : (item[column.accessorKey as keyof T] as React.ReactNode)}
                        </TableCell>
                      ))}
                    </TableRow>
                    {isExpanded && renderSubRow && (
                      <TableRow className="bg-surface-subtle hover:bg-surface-subtle border-b-0">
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
        <div className="flex min-w-0 max-w-full flex-col gap-3 border-t px-3 pt-4 sm:px-2 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
          <div className="flex min-w-0 flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:gap-4">
            <p className="text-xs sm:text-sm">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, totalItems)} of {totalItems}
            </p>

            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
              <span>Rows per page:</span>
              <Select
                value={pageSize.toString()}
                onValueChange={(value) => handlePageSizeChange(Number(value))}
              >
                <SelectTrigger className="h-8 w-[70px]">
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
            </div>
          </div>

          <Pagination className="mx-0 min-w-0 max-w-full justify-start overflow-x-auto pb-1 xl:w-auto xl:justify-end">
            <PaginationContent className="w-full justify-between sm:w-auto sm:min-w-max sm:justify-start">
              <PaginationItem>
                <PaginationPrevious
                  size={'sm'}
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage > 1) handlePageChange(currentPage - 1);
                  }}
                  className={cn(
                    'cursor-pointer',
                    currentPage <= 1 && 'pointer-events-none opacity-50',
                  )}
                />
              </PaginationItem>

              {pages.map((page, index) => (
                <PaginationItem key={index} className="hidden sm:inline-flex">
                  {page === '...' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      className="hover:cursor-pointer"
                      size={'sm'}
                      isActive={page === currentPage}
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(page as number);
                      }}
                    >
                      {page}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}

              <PaginationItem className="sm:hidden">
                <span className="whitespace-nowrap px-3 text-sm font-medium text-muted-foreground">
                  {currentPage} / {totalPages}
                </span>
              </PaginationItem>

              <PaginationItem>
                <PaginationNext
                  size={'sm'}
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage < totalPages) handlePageChange(currentPage + 1);
                  }}
                  className={cn(
                    'cursor-pointer',
                    currentPage >= totalPages && 'pointer-events-none opacity-50',
                  )}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
