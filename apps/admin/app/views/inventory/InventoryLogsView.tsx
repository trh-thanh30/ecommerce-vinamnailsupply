'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { InventoryAction, InventoryLog } from '@/app/features/inventory/api/inventory.api';
import { useAllInventoryLogs } from '@/app/features/inventory/hooks/use-inventory';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, STORE_TIME_ZONE } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Calendar, ChevronDown, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';

const inventoryActionFilters = ['IMPORT', 'EXPORT', 'ADJUST', 'DAMAGE', 'RETURN'] as const;

const inventoryLogDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: STORE_TIME_ZONE,
});

const inventoryActionStyles: Record<InventoryAction, { label: string; dotClass: string }> = {
  IMPORT: { label: 'Import', dotClass: 'bg-emerald-500' },
  EXPORT: { label: 'Export', dotClass: 'bg-blue-500' },
  ADJUST: { label: 'Adjust', dotClass: 'bg-amber-500' },
  DAMAGE: { label: 'Damage', dotClass: 'bg-red-500' },
  RETURN: { label: 'Return', dotClass: 'bg-purple-500' },
};

function isInventoryActionFilter(value: string): value is InventoryAction {
  return inventoryActionFilters.includes(value as InventoryAction);
}

export function InventoryLogsView() {
  const { currentPage, pageSize, setCurrentPage, setPageSize } = useTableControls();

  const [actionFilter, setActionFilter] = useState<InventoryAction | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data, isLoading, isFetching, refetch } = useAllInventoryLogs({
    page: currentPage,
    limit: pageSize,
    action: actionFilter === 'ALL' ? undefined : actionFilter,
    q: debouncedSearch || undefined,
  });

  const logs = useMemo<InventoryLog[]>(() => {
    return data?.data ?? [];
  }, [data]);

  const pagination = data?.pagination;

  const getActionColor = (action: string) => {
    switch (action) {
      case 'IMPORT':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'EXPORT':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'ADJUST':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'DAMAGE':
        return 'text-red-700 bg-red-50 border-red-200';
      case 'RETURN':
        return 'text-purple-700 bg-purple-50 border-purple-200';
      default:
        return 'text-gray-700 bg-gray-50 border-gray-200';
    }
  };

  const columns: Column<InventoryLog>[] = [
    {
      header: 'Product / Variant',
      accessorKey: 'inventory.product_name',
      sortable: false,
      cell: (log) => {
        const inv = log.inventory;
        const displayName = inv?.variant_name || inv?.product_name || 'Unknown Product';
        const isVariant = !!inv?.variant_name;

        return (
          <div className="flex flex-col py-1">
            <span className="font-semibold text-sm text-foreground">{displayName}</span>
            {isVariant && inv?.product_name && (
              <span className="text-[10px] text-muted-foreground italic mt-0.5">
                Product: {inv.product_name}
              </span>
            )}
          </div>
        );
      },
    },
    {
      header: 'Date / Time',
      accessorKey: 'created_at',
      sortable: false,
      cell: (log) => (
        <div className="flex items-center gap-2 text-muted-foreground text-xs font-medium">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground/75" />
          <span>{formatDate(log.created_at, { showTime: true })}</span>
        </div>
      ),
    },
    {
      header: 'Action',
      accessorKey: 'action',
      sortable: false,
      cell: (log) => (
        <span
          className={cn(
            'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
            getActionColor(log.action),
          )}
        >
          {log.action}
        </span>
      ),
    },
    {
      header: 'Qty Change',
      accessorKey: 'quantity',
      sortable: false,
      cell: (log) => (
        <span
          className={cn(
            'font-bold text-sm',
            log.quantity > 0 ? 'text-emerald-600' : 'text-destructive',
          )}
        >
          {log.quantity > 0 ? `+${log.quantity}` : log.quantity}
        </span>
      ),
    },
    {
      header: 'Stock Levels',
      accessorKey: 'before_qty',
      sortable: false,
      cell: (log) => (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground font-mono">{log.before_qty}</span>
          <span className="text-muted-foreground/50">→</span>
          <span className="font-bold font-mono text-foreground">{log.after_qty}</span>
        </div>
      ),
    },
    {
      header: 'Adjustment Note',
      accessorKey: 'note',
      sortable: false,
      cell: (log) => (
        <span className="text-xs text-foreground/80 max-w-50 truncate block" title={log.note || ''}>
          {log.note || '—'}
        </span>
      ),
    },
  ];

  const renderMobileCard = (log: InventoryLog) => {
    const inv = log.inventory;
    const displayName = inv?.product_name || inv?.variant_name || 'Unknown Product';
    const isNoteOpen = expandedNotes[log.id] ?? false;
    const actionStyle = inventoryActionStyles[log.action] ?? {
      label: log.action,
      dotClass: 'bg-zinc-400',
    };

    return (
      <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
        <dl className="space-y-3 p-3">
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Product name</dt>
            <dd className="text-sm font-semibold leading-5 text-foreground [overflow-wrap:anywhere]">
              {displayName}
            </dd>
          </div>
          {inv?.variant_name && (
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Variant</dt>
              <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                {inv.variant_name}
              </dd>
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Change</dt>
              <dd
                className={cn(
                  'text-base font-semibold tabular-nums [overflow-wrap:anywhere]',
                  log.quantity > 0
                    ? 'text-emerald-600'
                    : log.quantity < 0
                      ? 'text-destructive'
                      : 'text-foreground',
                )}
              >
                {log.quantity > 0 ? `+${log.quantity}` : log.quantity}
              </dd>
            </div>
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Before</dt>
              <dd className="text-base font-medium tabular-nums text-muted-foreground [overflow-wrap:anywhere]">
                {log.before_qty}
              </dd>
            </div>
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">After</dt>
              <dd className="text-base font-semibold tabular-nums text-foreground [overflow-wrap:anywhere]">
                {log.after_qty}
              </dd>
            </div>
          </div>
        </dl>

        {log.note && (
          <div className="px-3 pb-4 pt-1">
            <button
              type="button"
              className="flex cursor-pointer items-center gap-1 rounded-sm text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-expanded={isNoteOpen}
              aria-controls={`inventory-note-${log.id}`}
              onClick={() =>
                setExpandedNotes((previous) => ({
                  ...previous,
                  [log.id]: !previous[log.id],
                }))
              }
            >
              View note
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none',
                  isNoteOpen && 'rotate-180',
                )}
              />
            </button>
            <div
              id={`inventory-note-${log.id}`}
              aria-hidden={!isNoteOpen}
              className={cn(
                'grid transition-[grid-template-rows,opacity] duration-200 ease-in-out motion-reduce:transition-none',
                isNoteOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <p className="whitespace-pre-wrap pt-2 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                  {log.note}
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border/70 px-3 py-3 text-xs text-muted-foreground">
          <p className="inline-flex items-center gap-1.5 font-normal">
            <span
              aria-hidden="true"
              className={cn('h-1.5 w-1.5 shrink-0 rounded-full', actionStyle.dotClass)}
            />
            {actionStyle.label}
          </p>
          <time
            dateTime={new Date(log.created_at).toISOString()}
            title={formatDate(log.created_at, { showTime: true })}
            className="tabular-nums"
          >
            {inventoryLogDateFormatter.format(new Date(log.created_at))}
          </time>
        </div>
      </article>
    );
  };

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        {/* Header */}
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Inventory Logs</h2>
            <p className="text-muted-foreground">
              Track stock imports, exports, adjustments, returns, and write-offs.
            </p>
          </div>
          <Button
            variant="outline"
            className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            {isFetching ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>

        {/* Data Table Logs */}
        <div className="flex min-w-0 flex-col lg:flex-1 lg:min-h-0">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={(value) => {
              setSearchQuery(value);
              setCurrentPage(1);
            }}
            searchPlaceholder="Search product or variant..."
            sortSelect={
              <>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  {/* Filter Action Selector */}
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <Select
                      value={actionFilter}
                      onValueChange={(v) => {
                        setActionFilter(isInventoryActionFilter(v) ? v : 'ALL');
                        setCurrentPage(1);
                      }}
                    >
                      <SelectTrigger className="w-full sm:w-40">
                        <SelectValue placeholder="All Actions" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Actions</SelectItem>
                        <SelectItem value="IMPORT">Imports</SelectItem>
                        <SelectItem value="EXPORT">Exports</SelectItem>
                        <SelectItem value="ADJUST">Adjustments</SelectItem>
                        <SelectItem value="DAMAGE">Damages</SelectItem>
                        <SelectItem value="RETURN">Returns</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            }
            data={logs}
            columns={columns}
            renderMobileCard={renderMobileCard}
            isLoading={isLoading}
            isFetching={isFetching}
            emptyMessage="No stock adjustment logs found."
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={pagination?.total ?? 0}
            totalPages={pagination?.totalPages ?? 1}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            getRowId={(log) => log.id}
          />
        </div>
      </div>
    </ListLayOut>
  );
}
