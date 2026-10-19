'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { InventoryAction, InventoryItem } from '@/app/features/inventory/api/inventory.api';
import {
  useInventory,
  useInventoryLogs,
  useInventoryStats,
  useUpdateStock,
} from '@/app/features/inventory/hooks/use-inventory';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import type { ApiError } from '@repo/shared';
import { formatDate, STORE_TIME_ZONE, useDropdown, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { cn } from '@repo/ui/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  ChevronDown,
  Eye,
  History,
  Layers,
  Package,
  RefreshCcw,
  RefreshCw as RefreshCwIcon,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';

// ─── Stock Status Badge ───────────────────────────────────────────────────────

const inventoryUpdatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

const inventoryHistoryDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: STORE_TIME_ZONE,
});

const inventoryHistoryActionStyles: Record<InventoryAction, { label: string; dotClass: string }> = {
  IMPORT: { label: 'Import', dotClass: 'bg-emerald-500' },
  EXPORT: { label: 'Export', dotClass: 'bg-blue-500' },
  ADJUST: { label: 'Adjust', dotClass: 'bg-amber-500' },
  DAMAGE: { label: 'Damage', dotClass: 'bg-red-500' },
  RETURN: { label: 'Return', dotClass: 'bg-purple-500' },
};

function StockStatusBadge({ item }: { item: InventoryItem }) {
  const available = item.quantity - item.reserved;

  if (!item.is_tracking) {
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-gray-100 text-gray-600">
        Not Tracked
      </span>
    );
  }

  if (item.quantity <= 0) {
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-red-100 text-red-700">
        Out of Stock
      </span>
    );
  }

  if (item.quantity <= item.min_quantity) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700">
        <AlertTriangle className="h-3 w-3" />
        Low Stock
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700">
      In Stock ({available})
    </span>
  );
}

// ─── Update Stock Dialog ──────────────────────────────────────────────────────

function UpdateStockDialog({
  item,
  open,
  onOpenChange,
}: {
  item: InventoryItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [action, setAction] = useState<'IMPORT' | 'EXPORT' | 'ADJUST' | 'DAMAGE' | 'RETURN'>(
    'IMPORT',
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [note, setNote] = useState('');

  const updateStock = useUpdateStock();
  const { success: toastSuccess, error: toastError } = useToast();

  const handleSubmit = async () => {
    if (!item.id || quantity < 1) return;

    updateStock.mutate(
      { id: item.id, action, quantity, note: note || undefined },
      {
        onSuccess: () => {
          toastSuccess('Stock updated successfully');
          onOpenChange(false);
          setNote('');
          setQuantity(1);
          setAction('IMPORT');
        },
        onError: (err: ApiError) => {
          toastError(err?.message ?? 'Failed to update stock');
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0 rounded-none px-4 pb-6 pt-5 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-xl sm:rounded-lg sm:px-6">
        <DialogHeader className="-mx-4 shrink-0 border-b border-border/70 px-4 pb-4 sm:-mx-6 sm:px-6">
          <DialogTitle className="pr-8 text-left leading-tight">
            Update Stock — {item.product_name ?? 'Unknown'}
          </DialogTitle>
        </DialogHeader>

        <div className="-mx-4 grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-4 py-4 sm:-mx-6 sm:px-6">
          <div className="grid gap-2">
            <Label>Action</Label>
            <Select value={action} onValueChange={(v) => setAction(v as typeof action)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="IMPORT">Import (Add Stock)</SelectItem>
                <SelectItem value="EXPORT">Export (Remove Stock)</SelectItem>
                <SelectItem value="ADJUST">Adjust (Correction)</SelectItem>
                <SelectItem value="DAMAGE">Damage (Write-off)</SelectItem>
                <SelectItem value="RETURN">Return (Customer Return)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Quantity</Label>
            <Input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
          </div>

          <div className="grid gap-2">
            <Label>Note (optional)</Label>
            <Input
              placeholder="Reason for stock change..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground grid gap-1">
            <div className="flex justify-between">
              <span>Current Qty</span>
              <span className="font-semibold text-foreground">{item.quantity}</span>
            </div>
            <div className="flex justify-between">
              <span>Reserved</span>
              <span className="font-semibold text-foreground">{item.reserved}</span>
            </div>
            <div className="flex justify-between">
              <span>Min Qty</span>
              <span className="font-semibold text-foreground">{item.min_quantity}</span>
            </div>
          </div>
        </div>

        <DialogFooter className="-mx-4 shrink-0 flex-col-reverse gap-2 border-t border-border/70 px-4 pt-4 sm:-mx-6 sm:flex-row sm:px-6">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={updateStock.isPending}
            className="w-full cursor-pointer sm:w-auto"
          >
            {updateStock.isPending ? 'Updating...' : 'Confirm Update'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Inventory Log Dialog ─────────────────────────────────────────────────────

function InventoryLogDialog({
  item,
  open,
  onOpenChange,
}: {
  item: InventoryItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: logs, isLoading } = useInventoryLogs(item.id);
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const getActionColor = (action: string) => {
    switch (action) {
      case 'IMPORT':
        return 'text-gray-900-600 bg-emerald-50';
      case 'EXPORT':
        return 'text-blue-600 bg-blue-50';
      case 'ADJUST':
        return 'text-amber-600 bg-amber-50';
      case 'DAMAGE':
        return 'text-red-600 bg-red-50';
      case 'RETURN':
        return 'text-purple-600 bg-purple-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col rounded-none px-4 pb-6 pt-5 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-1.5rem)] sm:max-w-6xl sm:rounded-lg sm:px-6">
        <DialogHeader className="-mx-4 shrink-0 border-b border-border/70 px-4 pb-4 sm:-mx-6 sm:px-6">
          <DialogTitle className="pr-8 text-left leading-tight">
            Inventory History — {item.variant_name || item.product_name}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-auto py-4">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !logs || logs.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              No history found for this item.
            </div>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {logs.map((log) => {
                  const isNoteOpen = expandedNotes[log.id] ?? false;
                  const actionStyle = inventoryHistoryActionStyles[log.action] ?? {
                    label: log.action,
                    dotClass: 'bg-zinc-400',
                  };

                  return (
                    <article
                      key={log.id}
                      className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background"
                    >
                      <dl className="grid grid-cols-3 gap-3 p-3">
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
                      </dl>
                      {log.note && (
                        <div className="px-3 pb-4 pt-1">
                          <button
                            type="button"
                            className="flex cursor-pointer items-center gap-1 rounded-sm text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            aria-expanded={isNoteOpen}
                            aria-controls={`inventory-history-note-${log.id}`}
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
                            id={`inventory-history-note-${log.id}`}
                            aria-hidden={!isNoteOpen}
                            className={cn(
                              'grid transition-[grid-template-rows,opacity] duration-200 ease-in-out motion-reduce:transition-none',
                              isNoteOpen
                                ? 'grid-rows-[1fr] opacity-100'
                                : 'grid-rows-[0fr] opacity-0',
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
                            className={cn(
                              'h-1.5 w-1.5 shrink-0 rounded-full',
                              actionStyle.dotClass,
                            )}
                          />
                          {actionStyle.label}
                        </p>
                        <time
                          dateTime={new Date(log.created_at).toISOString()}
                          title={formatDate(log.created_at, { showTime: true })}
                          className="tabular-nums"
                        >
                          {inventoryHistoryDateFormatter.format(new Date(log.created_at))}
                        </time>
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className="hidden rounded-md border md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b">
                      <th className="px-3 py-2 text-left font-medium">Date</th>
                      <th className="px-3 py-2 text-left font-medium">Action</th>
                      <th className="px-3 py-2 text-right font-medium">Change</th>
                      <th className="px-3 py-2 text-right font-medium">Before</th>
                      <th className="px-3 py-2 text-right font-medium">After</th>
                      <th className="px-3 py-2 text-left font-medium">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-muted/30">
                        <td className="px-3 py-2 whitespace-nowrap text-xs text-muted-foreground">
                          {formatDate(log.created_at, { showTime: true })}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={cn(
                              'text-[10px] uppercase font-bold px-1.5 py-0.5 rounded',
                              getActionColor(log.action),
                            )}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td
                          className={cn(
                            'px-3 py-2 text-right font-semibold',
                            log.quantity > 0 ? 'text-gray-900-600' : 'text-red-600',
                          )}
                        >
                          {log.quantity > 0 ? `+${log.quantity}` : log.quantity}
                        </td>
                        <td className="px-3 py-2 text-right text-muted-foreground">
                          {log.before_qty}
                        </td>
                        <td className="px-3 py-2 text-right font-medium">{log.after_qty}</td>
                        <td className="px-3 py-2 text-xs max-w-50 truncate" title={log.note || ''}>
                          {log.note || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="-mx-4 shrink-0 flex-col-reverse gap-2 border-t border-border/70 px-4 pt-4 sm:-mx-6 sm:flex-row sm:px-6">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Inventory Action Menu ──────────────────────────────────────────────────────

function InventoryActionMenu({ item }: { item: InventoryItem }) {
  const { isOpen, open, close } = useDropdown();
  const [updateOpen, setUpdateOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  return (
    <>
      <Popover open={isOpen} onOpenChange={(val) => (val ? open() : close())}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" title="Actions" className="h-8 w-8 cursor-pointer">
            <span className="sr-only">Open menu</span>
            <span className="font-bold tracking-widest leading-none flex items-center justify-center">
              ...
            </span>
          </Button>
        </PopoverTrigger>

        <PopoverContent align="end" className="w-48 p-2 flex flex-col gap-1 z-50">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="w-full justify-start h-8 px-2 text-xs cursor-pointer"
            onClick={close}
          >
            <Link href={`/inventory/${item.id}`}>
              <Eye className="h-4 w-4 mr-2 text-muted-foreground" />
              View Details
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start h-8 px-2 text-xs cursor-pointer"
            onClick={() => {
              close();
              setUpdateOpen(true);
            }}
          >
            <RefreshCcw className="h-4 w-4 mr-2" />
            Update Stock
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start h-8 px-2 text-xs cursor-pointer"
            onClick={() => {
              close();
              setLogOpen(true);
            }}
          >
            <History className="h-4 w-4 mr-2" />
            View Logs
          </Button>
        </PopoverContent>
      </Popover>

      <UpdateStockDialog item={item} open={updateOpen} onOpenChange={setUpdateOpen} />
      <InventoryLogDialog item={item} open={logOpen} onOpenChange={setLogOpen} />
    </>
  );
}

// ─── Main View ────────────────────────────────────────────────────────────────

export function InventoryStockView() {
  const {
    currentPage,
    pageSize,
    sortField,
    sortOrder,
    searchQuery,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    handleSort,
  } = useTableControls();

  const [showLowStock, setShowLowStock] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const {
    data,
    isLoading,
    isFetching,
    refetch: refetchInventory,
  } = useInventory({
    q: debouncedSearch || undefined,
    page: currentPage,
    limit: pageSize,
    sort_by: sortField || 'updated_at',
    sort: sortOrder || 'desc',
    low_stock: showLowStock || undefined,
  });

  const {
    data: statsData,
    isLoading: isStatsLoading,
    isFetching: isFetchingStats,
    refetch: refetchStats,
  } = useInventoryStats();

  const isRefreshing = isFetching || isFetchingStats;

  const items = useMemo<InventoryItem[]>(() => {
    return data?.data ?? [];
  }, [data]);
  const pagination = data?.pagination;
  const statCards = useMemo(
    () => [
      {
        title: 'Total Records',
        value: statsData?.total_items?.toLocaleString() ?? '—',
        icon: Package,
        description: 'All inventory records',
      },
      {
        title: 'Tracked Items',
        value: statsData?.tracked_items?.toLocaleString() ?? '—',
        icon: BarChart3,
        description: 'Items with tracking on',
      },
      {
        title: 'Low Stock',
        value: statsData?.low_stock_items?.toLocaleString() ?? '—',
        icon: AlertTriangle,
        description: 'Below minimum threshold',
        alert: (statsData?.low_stock_items ?? 0) > 0,
      },
      {
        title: 'Out of Stock',
        value: statsData?.out_of_stock_items?.toLocaleString() ?? '—',
        icon: ArrowDownCircle,
        description: 'Zero quantity',
        alert: (statsData?.out_of_stock_items ?? 0) > 0,
      },
      {
        title: 'Total Quantity',
        value: statsData?.total_quantity?.toLocaleString() ?? '—',
        icon: Layers,
        description: 'Sum of all units',
      },
    ],
    [statsData],
  );

  const columns: Column<InventoryItem>[] = [
    {
      header: 'Product',
      accessorKey: 'product_name',
      sortable: true,
      cell: (item) => {
        const product = item.product;
        const imageUrl =
          (product?.images && product.images.length > 0 ? product.images[0] : null) ||
          '/images/vinam-no-image-thumb.svg';

        return (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded bg-muted flex items-center justify-center shrink-0 relative overflow-hidden">
              <Image
                src={imageUrl}
                alt={item.product_name ?? ''}
                fill
                className="object-cover"
                sizes="40px"
              />
            </div>
            <div className="flex flex-col overflow-hidden">
              {product?.id ? (
                <Link
                  href={`/products/details/${product.slug}`}
                  className="font-semibold whitespace-nowrap hover:underline text-primary text-sm truncate"
                >
                  {item.variant_name || item.product_name || '—'}
                </Link>
              ) : (
                <span className="font-semibold text-sm truncate">
                  {item.variant_name || item.product_name || '—'}
                </span>
              )}
              {item.variant_name && item.product_name && (
                <span className="text-[10px] text-muted-foreground truncate italic">
                  - {item.product_name}
                </span>
              )}
              {product?.sku && (
                <span className="text-xs text-muted-foreground font-mono">{product.sku}</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      header: 'Category / Brand',
      accessorKey: 'product.category',
      sortable: false,
      cell: (item) => (
        <div className="flex flex-col gap-1">
          {item.product?.category?.name ? (
            <span className="text-xs bg-gray-100 py-0.5 px-2 rounded-md text-muted-foreground font-semibold w-fit">
              {item.product.category.name}
            </span>
          ) : null}
          {item.product?.brand?.name ? (
            <span className="text-xs bg-blue-50 py-0.5 px-2 rounded-md text-blue-600 font-semibold w-fit">
              {item.product.brand.name}
            </span>
          ) : null}
          {!item.product?.category?.name && !item.product?.brand?.name && (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
      ),
    },
    {
      header: 'Quantity',
      accessorKey: 'quantity',
      sortable: true,
      cell: (item) => (
        <div className="flex flex-col items-start gap-0.5">
          <span className="font-bold text-base">{item.quantity}</span>
          {item.reserved > 0 && (
            <span className="text-xs text-amber-600 flex items-center gap-0.5">
              <ArrowUpCircle className="h-3 w-3" />
              {item.reserved} reserved
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Available',
      accessorKey: 'reserved',
      sortable: false,
      cell: (item) => {
        const available = item.quantity - item.reserved;
        return (
          <span
            className={`font-semibold ${available <= 0 ? 'text-red-600' : available <= item.min_quantity ? 'text-amber-600' : 'text-gray-900-600'}`}
          >
            {available}
          </span>
        );
      },
    },
    {
      header: 'Min Threshold',
      accessorKey: 'min_quantity',
      sortable: true,
      cell: (item) => (
        <span className="text-muted-foreground font-semibold text-xs">{item.min_quantity}</span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'is_tracking',
      sortable: false,
      cell: (item) => <StockStatusBadge item={item} />,
    },
    {
      header: 'Last Updated',
      accessorKey: 'updated_at',
      sortable: true,
      cell: (item) => (
        <span className="text-muted-foreground text-xs">
          {formatDate(item.updated_at, { showTime: true })}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-left',
      cell: (item) => <InventoryActionMenu item={item} />,
    },
  ];

  const renderMobileCard = (item: InventoryItem) => {
    const product = item.product;
    const imageUrl =
      (product?.images && product.images.length > 0 ? product.images[0] : null) ||
      '/images/vinam-no-image-thumb.svg';
    const available = item.quantity - item.reserved;
    const stockStatus = !item.is_tracking
      ? { label: 'Not Tracked', dotClass: 'bg-zinc-400' }
      : item.quantity <= 0
        ? { label: 'Out of Stock', dotClass: 'bg-red-500' }
        : item.quantity <= item.min_quantity
          ? { label: 'Low Stock', dotClass: 'bg-amber-500' }
          : { label: `In Stock (${available})`, dotClass: 'bg-emerald-500' };

    return (
      <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
        <div className="relative aspect-square w-full overflow-hidden bg-muted/20">
          <Image
            src={imageUrl}
            alt={item.product_name || item.variant_name || 'Product image'}
            fill
            className="object-contain"
            sizes="(max-width: 767px) 100vw, 320px"
          />
        </div>
        <dl className="space-y-3 p-3">
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Product name</dt>
            <dd>
              {product?.slug ? (
                <Link
                  href={`/products/details/${product.slug}`}
                  className="line-clamp-2 text-sm font-semibold leading-5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]"
                  title={item.product_name || item.variant_name || 'Unknown product'}
                >
                  {item.product_name || item.variant_name || 'Unknown product'}
                </Link>
              ) : (
                <p className="line-clamp-2 text-sm font-semibold leading-5 text-foreground [overflow-wrap:anywhere]">
                  {item.product_name || item.variant_name || 'Unknown product'}
                </p>
              )}
            </dd>
          </div>
          {item.variant_name && (
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Variant</dt>
              <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                {item.variant_name}
              </dd>
            </div>
          )}
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">SKU</dt>
            <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
              {product?.sku || 'No SKU'}
            </dd>
          </div>
          {product?.category?.name && (
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Category</dt>
              <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                {product.category.name}
              </dd>
            </div>
          )}
          {product?.brand?.name && (
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Brand</dt>
              <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                {product.brand.name}
              </dd>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Quantity</dt>
              <dd className="text-base font-semibold tabular-nums text-foreground">
                {item.quantity}
              </dd>
            </div>
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Available</dt>
              <dd
                className={cn(
                  'text-base font-semibold tabular-nums',
                  available <= 0
                    ? 'text-red-600'
                    : available <= item.min_quantity
                      ? 'text-amber-600'
                      : 'text-foreground',
                )}
              >
                {available}
              </dd>
            </div>
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Reserved</dt>
              <dd className="text-sm font-medium tabular-nums text-foreground">{item.reserved}</dd>
            </div>
            <div className="min-w-0 space-y-1">
              <dt className="text-xs text-muted-foreground">Threshold</dt>
              <dd className="text-sm font-medium tabular-nums text-foreground">
                {item.min_quantity}
              </dd>
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Updated</dt>
            <dd className="text-xs font-medium leading-5 text-foreground">
              <time
                dateTime={new Date(item.updated_at).toISOString()}
                title={formatDate(item.updated_at, { showTime: true })}
              >
                {inventoryUpdatedDateFormatter.format(new Date(item.updated_at))}
              </time>
            </dd>
          </div>
        </dl>

        <div className="flex items-center gap-2 border-t border-border/70 px-3 py-2">
          <p className="mr-auto inline-flex min-w-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
            <span
              aria-hidden="true"
              className={cn('h-1.5 w-1.5 shrink-0 rounded-full', stockStatus.dotClass)}
            />
            {stockStatus.label}
          </p>
          <div className="shrink-0">
            <InventoryActionMenu item={item} />
          </div>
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
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Inventory Stock</h2>
            <p className="text-muted-foreground">Monitor and manage your product stock levels.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
              disabled={isRefreshing}
              onClick={() => {
                refetchInventory();
                refetchStats();
              }}
            >
              <RefreshCwIcon className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <div className="flex items-center gap-2 text-sm">
              <Checkbox
                id="low-stock-filter"
                checked={showLowStock}
                onCheckedChange={(checked: boolean) => {
                  setShowLowStock(checked);
                  setCurrentPage(1);
                }}
              />
              <Label htmlFor="low-stock-filter" className="cursor-pointer">
                Low Stock Only
              </Label>
            </div>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid min-w-0 gap-4 lg:grid-cols-3 xl:grid-cols-5">
          {isStatsLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <Card key={i} className="min-w-0">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-4 rounded-full" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16 mb-1" />
                    <Skeleton className="h-3 w-32" />
                  </CardContent>
                </Card>
              ))
            : statCards.map((stat) => (
                <Card
                  key={stat.title}
                  className={`min-w-0 transition-shadow hover:shadow-md ${stat.alert ? 'border-amber-300' : ''}`}
                >
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="min-w-0 truncate text-sm font-medium">
                      {stat.title}
                    </CardTitle>
                    <stat.icon
                      className={`h-4 w-4 ${stat.alert ? 'text-amber-500' : 'text-muted-foreground'}`}
                    />
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${stat.alert ? 'text-amber-600' : ''}`}>
                      {stat.value}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                  </CardContent>
                </Card>
              ))}
        </div>

        {/* Data Table */}
        <div className="flex min-w-0 flex-col lg:flex-1 lg:min-h-0">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search product, variant, SKU..."
            data={items}
            columns={columns}
            renderMobileCard={renderMobileCard}
            isLoading={isLoading}
            isFetching={isFetching}
            emptyMessage="No inventory records found."
            sortField={sortField}
            sortOrder={sortOrder}
            onSort={handleSort}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={pagination?.total ?? 0}
            totalPages={pagination?.totalPages ?? 1}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            getRowId={(item) => item.id}
          />
        </div>
      </div>
    </ListLayOut>
  );
}
