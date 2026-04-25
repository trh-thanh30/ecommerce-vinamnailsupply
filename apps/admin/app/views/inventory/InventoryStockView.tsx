'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { InventoryItem } from '@/app/features/inventory/api/inventory.api';
import {
  useInventory,
  useInventoryLogs,
  useInventoryStats,
  useUpdateStock,
} from '@/app/features/inventory/hooks/use-inventory';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import type { ApiError, PaginatedInventoryResponse } from '@repo/shared';
import { formatDate, useToast } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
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
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 text-gray-900-700">
      In Stock ({available})
    </span>
  );
}

// ─── Update Stock Dialog ──────────────────────────────────────────────────────

function UpdateStockDialog({ item }: { item: InventoryItem }) {
  const [open, setOpen] = useState(false);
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
          setOpen(false);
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-full px-2 text-xs cursor-pointer sm:w-auto"
        >
          <RefreshCcw className="h-3 w-3 mr-1" />
          Update
        </Button>
      </DialogTrigger>
      <DialogContent className="h-[100dvh] max-h-[100dvh] w-screen max-w-none rounded-none px-4 pb-6 pt-5 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-xl sm:rounded-lg sm:px-6">
        <DialogHeader>
          <DialogTitle className="pr-8 text-left leading-tight">
            Update Stock — {item.product_name ?? 'Unknown'}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-4">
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

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => setOpen(false)}>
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

function InventoryLogDialog({ item }: { item: InventoryItem }) {
  const [open, setOpen] = useState(false);
  const { data: logs, isLoading } = useInventoryLogs(item.id);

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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-full px-2 text-xs cursor-pointer sm:w-auto"
        >
          <History className="h-3 w-3 mr-1" />
          Logs
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-[100dvh] max-h-[100dvh] w-screen max-w-none flex-col rounded-none px-4 pb-6 pt-5 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-1.5rem)] sm:max-w-3xl sm:rounded-lg sm:px-6">
        <DialogHeader>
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
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-border/70 bg-background p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">
                          {formatDate(log.created_at, { showTime: true })}
                        </p>
                        <span
                          className={cn(
                            'mt-2 inline-flex rounded px-1.5 py-0.5 text-[10px] font-bold uppercase',
                            getActionColor(log.action),
                          )}
                        >
                          {log.action}
                        </span>
                      </div>
                      <p
                        className={cn(
                          'shrink-0 text-sm font-semibold',
                          log.quantity > 0 ? 'text-gray-900-600' : 'text-red-600',
                        )}
                      >
                        {log.quantity > 0 ? `+${log.quantity}` : log.quantity}
                      </p>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-muted/40 px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          Before
                        </p>
                        <p className="mt-1 text-sm font-bold">{log.before_qty}</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 px-3 py-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                          After
                        </p>
                        <p className="mt-1 text-sm font-bold">{log.after_qty}</p>
                      </div>
                    </div>
                    <div className="mt-3 rounded-lg border border-dashed border-border/70 px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Note
                      </p>
                      <p className="mt-1 text-xs text-foreground">{log.note || '-'}</p>
                    </div>
                  </div>
                ))}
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
                        <td
                          className="px-3 py-2 text-xs max-w-[200px] truncate"
                          title={log.note || ''}
                        >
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

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => setOpen(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Expanded Row Detail ──────────────────────────────────────────────────────

function InventoryDetailRow({ item }: { item: InventoryItem }) {
  const available = item.quantity - item.reserved;
  const product = item.product;

  return (
    <div className="p-4 grid md:grid-cols-2 gap-6">
      {/* Product Info */}
      <div>
        <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
          Product Details
        </h4>
        <div className="grid gap-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Name</span>
            <span className="font-medium">{product?.name ?? item.product_name ?? '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">SKU</span>
            <span className="font-mono text-xs font-semibold">{product?.sku ?? '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Category</span>
            <span>{product?.category?.name ?? '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Brand</span>
            <span>{product?.brand?.name ?? '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Base Price</span>
            <span className="font-semibold">
              {product?.base_price ? `$${Number(product.base_price).toFixed(2)}` : '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status</span>
            <Badge variant="outline" className="text-xs">
              {product?.status ?? '—'}
            </Badge>
          </div>
        </div>
      </div>

      {/* Inventory Info */}
      <div>
        <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
          Inventory Details
        </h4>
        <div className="grid gap-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total Quantity</span>
            <span className="font-semibold">{item.quantity}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Reserved</span>
            <span className="font-semibold text-amber-600">{item.reserved}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Available</span>
            <span
              className={`font-semibold ${available <= 0 ? 'text-red-600' : 'text-gray-900-600'}`}
            >
              {available}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Min Threshold</span>
            <span className="font-semibold">{item.min_quantity}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tracking</span>
            <Badge variant={item.is_tracking ? 'default' : 'secondary'} className="text-xs">
              {item.is_tracking ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Last Updated</span>
            <span className="text-xs">{formatDate(item.updated_at, { showTime: true })}</span>
          </div>
        </div>
      </div>
    </div>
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
    if (!data) return [];
    // If the response is { data: { data: [...], pagination: { ... } } }
    const actualData = data.data as unknown as
      | PaginatedInventoryResponse['data']
      | PaginatedInventoryResponse;
    if (actualData && 'data' in actualData && Array.isArray(actualData.data))
      return actualData.data;
    if (actualData && Array.isArray(actualData)) return actualData;
    if (data.data && Array.isArray(data.data)) return data.data;
    if (Array.isArray(data)) return data;
    console.warn('[InventoryStockView] Unexpected API response format:', data);
    return [];
  }, [data]);

  const pagination = data
    ? (data as unknown as { data?: { pagination?: PaginatedInventoryResponse['pagination'] } }).data
        ?.pagination ||
      (data as unknown as { pagination?: PaginatedInventoryResponse['pagination'] }).pagination
    : undefined;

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
          'https://placehold.co/400x400?text=No+Image';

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
      cell: (item) => (
        <div className="flex items-center">
          <UpdateStockDialog item={item} />
          <InventoryLogDialog item={item} />
        </div>
      ),
    },
  ];

  const renderMobileCard = (item: InventoryItem) => {
    const product = item.product;
    const imageUrl =
      (product?.images && product.images.length > 0 ? product.images[0] : null) ||
      'https://placehold.co/400x400?text=No+Image';
    const available = item.quantity - item.reserved;

    return (
      <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
        <div className="flex items-start gap-3 p-4">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
            <Image
              src={imageUrl}
              alt={item.product_name ?? ''}
              fill
              className="object-cover"
              sizes="56px"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {product?.slug ? (
                  <Link
                    href={`/products/details/${product.slug}`}
                    className="block truncate text-sm font-semibold text-primary hover:underline"
                  >
                    {item.variant_name || item.product_name || '—'}
                  </Link>
                ) : (
                  <p className="truncate text-sm font-semibold">
                    {item.variant_name || item.product_name || '—'}
                  </p>
                )}
                {item.variant_name && item.product_name && (
                  <p className="mt-1 truncate text-[11px] italic text-muted-foreground">
                    {item.product_name}
                  </p>
                )}
                {product?.sku && (
                  <p className="mt-1 truncate text-[11px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                    {product.sku}
                  </p>
                )}
              </div>
              <div className="shrink-0">
                <StockStatusBadge item={item} />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {item.product?.category?.name ? (
                <span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {item.product.category.name}
                </span>
              ) : null}
              {item.product?.brand?.name ? (
                <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                  {item.product.brand.name}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t px-4 py-3">
          <div className="rounded-lg bg-muted/40 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Quantity
            </p>
            <p className="mt-1 text-sm font-bold">{item.quantity}</p>
          </div>
          <div className="rounded-lg bg-muted/40 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Available
            </p>
            <p
              className={cn(
                'mt-1 text-sm font-bold',
                available <= 0
                  ? 'text-red-600'
                  : available <= item.min_quantity
                    ? 'text-amber-600'
                    : 'text-gray-900-600',
              )}
            >
              {available}
            </p>
          </div>
          <div className="rounded-lg border border-dashed border-border/70 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Reserved
            </p>
            <p className="mt-1 text-xs font-medium text-foreground">{item.reserved}</p>
          </div>
          <div className="rounded-lg border border-dashed border-border/70 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Threshold
            </p>
            <p className="mt-1 text-xs font-medium text-foreground">{item.min_quantity}</p>
          </div>
        </div>

        <div className="border-t px-4 py-3">
          <p className="truncate text-xs text-muted-foreground">
            Updated {formatDate(item.updated_at, { showTime: true })}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3">
            <UpdateStockDialog item={item} />
            <InventoryLogDialog item={item} />
          </div>
        </div>
      </div>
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
        <div className="grid min-w-0 gap-4 md:grid-cols-3 lg:grid-cols-5">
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
            searchPlaceholder="Search by product name..."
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
            renderSubRow={(item) => <InventoryDetailRow item={item} />}
          />
        </div>
      </div>
    </ListLayOut>
  );
}
