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
    <Card className="flex flex-col flex-1 min-h-0">
      <CardHeader className="pb-3 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="relative w-full max-sm:max-w-none max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={searchPlaceholder}
              className="pl-8"
              value={searchQuery ?? ''}
              onChange={(e) => onSearchChange?.(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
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
              />
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 min-h-0 overflow-hidden">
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
