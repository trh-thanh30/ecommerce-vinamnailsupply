import React from 'react';
import { Card, CardContent, CardHeader } from '@repo/ui/card';
import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';
import { Input } from '@repo/ui/input';
import { Search } from 'lucide-react';
import { DataTable, type DataTableProps } from './data-table';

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
  ...tableProps
}: DataTableCardProps<T>) {
  return (
    <Card className="flex min-w-0 flex-col overflow-hidden md:flex-1 md:min-h-0">
      <CardHeader className="shrink-0 pb-3">
        <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full min-w-0 max-w-full md:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              className="w-full min-w-0 pl-8"
              value={searchQuery ?? ''}
              onChange={(e) => onSearchChange?.(e.target.value)}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row md:shrink-0">
            {sortSelect}
            {showDatePicker && onDateRangeChange && (
              <DatePickerWithRange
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
                className="min-w-0 w-full [&>button]:w-full [&>button]:min-w-0 [&>button]:justify-start [&>button]:truncate md:w-auto"
              />
            )}
          </div>
        </div>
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
