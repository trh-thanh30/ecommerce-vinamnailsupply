import { Table as BaseTable, TableCell as BaseTableCell } from '@repo/ui/table';
import { cn } from '@repo/ui/lib/utils';
import type { ComponentProps, ComponentPropsWithoutRef } from 'react';

// Only direct table cells are styled, leaving nested content and mobile layouts intact.
const desktopTableClasses =
  'md:w-full md:border-collapse md:[&>thead>tr>th]:h-11 md:[&>thead>tr>th]:p-3 md:[&>thead>tr>th]:text-xs md:[&>thead>tr>th]:font-medium md:[&>thead>tr>th]:uppercase md:[&>thead>tr>th]:bg-background md:[&>thead>tr>th]:text-muted-foreground md:[&>thead>tr>th]:border-b md:[&>thead>tr>th]:border-border md:[&>tbody>tr>td:not([colspan])]:p-3 md:[&>tbody>tr>td:not([colspan])]:border-b md:[&>tbody>tr>td:not([colspan])]:border-border md:[&>tbody>tr:last-child>td]:border-b-0';

export function Table({ className, ...props }: ComponentProps<typeof BaseTable>) {
  return <BaseTable {...props} className={cn(className, desktopTableClasses)} />;
}

export function NativeTable({ className, ...props }: ComponentPropsWithoutRef<'table'>) {
  return <table {...props} className={cn(className, desktopTableClasses)} />;
}

export function TableCell({ className, ...props }: ComponentProps<typeof BaseTableCell>) {
  return <BaseTableCell {...props} className={cn('font-normal text-foreground/70', className)} />;
}
