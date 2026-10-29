'use client';

import { DatePickerWithRange } from '@repo/ui/date-picker-with-range';
import { Input } from '@repo/ui/input';
import { cn } from '@repo/ui/lib/utils';
import { SelectTrigger } from '@repo/ui/select';
import { Search, type LucideIcon } from 'lucide-react';
import * as React from 'react';

export const TableSearch = React.forwardRef<HTMLInputElement, React.ComponentProps<typeof Input>>(
  ({ className, ...props }, ref) => (
    <div className={cn('relative w-full min-w-0', className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        {...props}
        ref={ref}
        aria-label={props['aria-label'] ?? props.placeholder ?? 'Search'}
        className="h-10 w-full min-w-0 pl-10 pr-4"
      />
    </div>
  ),
);
TableSearch.displayName = 'TableSearch';

export const TableFilterSelect = React.forwardRef<
  React.ComponentRef<typeof SelectTrigger>,
  React.ComponentPropsWithoutRef<typeof SelectTrigger> & { icon?: LucideIcon }
>(({ className, children, icon: Icon, ...props }, ref) => (
  <SelectTrigger
    {...props}
    ref={ref}
    className={cn(
      'h-10 w-full min-w-0 gap-2 px-4 text-left text-xs font-semibold text-foreground',
      className,
    )}
  >
    <div className="flex min-w-0 flex-1 items-center gap-2 [&>span]:truncate">
      {Icon ? (
        <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      ) : null}
      {children}
    </div>
  </SelectTrigger>
));
TableFilterSelect.displayName = 'TableFilterSelect';

export function TableDateFilter({
  className,
  ...props
}: React.ComponentProps<typeof DatePickerWithRange>) {
  return (
    <DatePickerWithRange
      {...props}
      className={cn(
        'w-full min-w-0 [&>button]:h-10 [&>button]:w-full [&>button]:min-w-0 [&>button]:justify-start [&>button]:truncate [&>button]:px-4 [&>button]:text-xs [&>button]:font-semibold [&>button]:text-foreground [&>button>svg]:text-muted-foreground',
        className,
      )}
    />
  );
}
