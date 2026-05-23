'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { InventoryAction, InventoryLog } from '@/app/features/inventory/api/inventory.api';
import { useAllInventoryLogs } from '@/app/features/inventory/hooks/use-inventory';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Calendar, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';

const inventoryActionFilters = ['IMPORT', 'EXPORT', 'ADJUST', 'DAMAGE', 'RETURN'] as const;

function isInventoryActionFilter(value: string): value is InventoryAction {
  return inventoryActionFilters.includes(value as InventoryAction);
}

export function InventoryLogsView() {
  const { currentPage, pageSize, setCurrentPage, setPageSize } = useTableControls();

  const [actionFilter, setActionFilter] = useState<InventoryAction | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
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
    const displayName = inv?.variant_name || inv?.product_name || 'Unknown Product';

    return (
      <Card className="shadow-sm border-border overflow-hidden">
        <div className="p-4 flex flex-col gap-3">
          <div className="flex justify-between items-start gap-2">
            <div>
              <h4 className="font-bold text-sm text-foreground">{displayName}</h4>
              {inv?.variant_name && inv?.product_name && (
                <p className="text-[10px] text-muted-foreground italic mt-0.5">
                  Product: {inv.product_name}
                </p>
              )}
            </div>
            <span
              className={cn(
                'inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase border',
                getActionColor(log.action),
              )}
            >
              {log.action}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 bg-muted/30 rounded-lg p-2.5 text-center text-xs">
            <div>
              <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                Change
              </p>
              <p
                className={cn(
                  'mt-1 font-bold',
                  log.quantity > 0 ? 'text-emerald-600' : 'text-destructive',
                )}
              >
                {log.quantity > 0 ? `+${log.quantity}` : log.quantity}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                Before
              </p>
              <p className="mt-1 font-semibold text-muted-foreground font-mono">{log.before_qty}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                After
              </p>
              <p className="mt-1 font-bold text-foreground font-mono">{log.after_qty}</p>
            </div>
          </div>

          <div className="flex flex-col gap-1 border-t pt-2 mt-1 text-xs">
            {log.note && (
              <p className="text-foreground/80 bg-muted/20 rounded p-1.5 border border-dashed border-border/50 text-[11px]">
                <span className="font-semibold text-muted-foreground mr-1">Note:</span> {log.note}
              </p>
            )}
            <p className="text-[10px] text-muted-foreground text-right mt-1">
              Logged: {formatDate(log.created_at, { showTime: true })}
            </p>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        {/* Header */}
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl flex items-center gap-2">
              Stock Adjustment History Logs
            </h2>
            <p className="text-muted-foreground">
              Trace every single stock import, export, adjustments, returns, and write-offs.
            </p>
          </div>
          <Button
            variant="outline"
            className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto shadow-sm"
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
                  <div className="flex items-center gap-2">
                    <Select
                      value={actionFilter}
                      onValueChange={(v) => {
                        setActionFilter(isInventoryActionFilter(v) ? v : 'ALL');
                        setCurrentPage(1);
                      }}
                    >
                      <SelectTrigger className="w-40 shadow-sm">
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
