import React from 'react';
import { Card, CardContent, CardHeader } from '@repo/ui/card';
import { Button } from '@repo/ui/button';
import { X } from 'lucide-react';
import { DataTable, type DataTableProps } from './data-table';
import { TableDateFilter, TableSearch } from './table-filters';

export interface DataTableCardProps<T> extends DataTableProps<T> {
  // Search
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;

  // Date Range
  dateRange?: { from?: string; to?: string };
  onDateRangeChange?: (range?: { from?: string; to?: string }) => void;
  showDatePicker?: boolean;
  isFetching?: boolean;

  // Sort Select
  sortSelect?: React.ReactNode;

  // Additional controls to the right of search
  toolbarActions?: React.ReactNode;

  // Optional full-width filter row below search and sort
  filterBar?: React.ReactNode;
}

export function DataTableCard<T>({
  searchQuery,
  searchPlaceholder = 'Search...',
  dateRange,
  onDateRangeChange,
  showDatePicker = false,
  onSearchChange,
  isFetching,
  sortSelect,
  toolbarActions,
  filterBar,
  ...tableProps
}: DataTableCardProps<T>) {
  return (
    <Card className="flex min-w-0 flex-col overflow-hidden md:flex-1 md:min-h-0">
      <CardHeader className="shrink-0 pb-3">
        <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <TableSearch
            className="max-w-full md:max-w-sm"
            placeholder={searchPlaceholder}
            value={searchQuery ?? ''}
            onChange={(e) => onSearchChange?.(e.target.value)}
          />
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row md:shrink-0">
            {toolbarActions}
            {sortSelect}
            {showDatePicker && onDateRangeChange && (
              <div className="flex min-w-0 items-center gap-2">
                <TableDateFilter
                  date={{
                    from: dateRange?.from ? new Date(dateRange.from) : undefined,
                    to: dateRange?.to ? new Date(dateRange.to) : undefined,
                  }}
                  setDate={(date) =>
                    onDateRangeChange(
                      date
                        ? {
                            from: date.from ? date.from.toISOString() : undefined,
                            to: date.to ? date.to.toISOString() : undefined,
                          }
                        : undefined,
                    )
                  }
                  disabled={{ after: new Date() }}
                  className="flex-1 md:w-72 md:flex-none"
                />
                {(dateRange?.from || dateRange?.to) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 shrink-0 border border-dashed text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onDateRangeChange(undefined)}
                    title="Clear date range"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
        {filterBar ? <div className="border-t pt-3">{filterBar}</div> : null}
      </CardHeader>
      <CardContent className="min-w-0 overflow-hidden md:flex-1 md:min-h-0">
        <DataTable
          renderSubRow={tableProps.renderSubRow}
          getRowId={tableProps.getRowId}
          isFetching={isFetching}
          {...tableProps}
        />
      </CardContent>
    </Card>
  );
}
