'use client';

import { useInventoryItem, useInventoryLogs } from '@/app/features/inventory/hooks/use-inventory';
import type { InventoryAction } from '@/app/features/inventory/api/inventory.api';
import { formatCurrency, formatDate, STORE_TIME_ZONE } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import { AlertTriangle, ArrowLeft, ChevronDown, History, Layers, Package } from 'lucide-react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

const inventoryDetailDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: STORE_TIME_ZONE,
});

const inventoryDetailActionStyles: Record<InventoryAction, { label: string; dotClass: string }> = {
  IMPORT: { label: 'Import', dotClass: 'bg-emerald-500' },
  EXPORT: { label: 'Export', dotClass: 'bg-blue-500' },
  ADJUST: { label: 'Adjust', dotClass: 'bg-amber-500' },
  DAMAGE: { label: 'Damage', dotClass: 'bg-red-500' },
  RETURN: { label: 'Return', dotClass: 'bg-purple-500' },
};

export function InventoryDetailView() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const { data: item, isLoading, error } = useInventoryItem(id);
  const { data: logs, isLoading: isLogsLoading } = useInventoryLogs(id);

  const available = useMemo(() => {
    if (!item) return 0;
    return item.quantity - item.reserved;
  }, [item]);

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

  if (isLoading) {
    return (
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-full max-w-64" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
        <AlertTriangle className="h-12 w-12 text-destructive animate-bounce" />
        <h2 className="text-xl font-bold">Inventory Item Not Found</h2>
        <p className="text-muted-foreground">The requested inventory item could not be loaded.</p>
        <Button onClick={() => router.push('/inventory')}>Go back to Inventory</Button>
      </div>
    );
  }

  const product = item.product;
  const imageUrl =
    (product?.images && product.images.length > 0 ? product.images[0] : null) ||
    '/images/vinam-no-image-card.svg';

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-4 sm:gap-6">
      {/* Top Navigation / Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
          <Button
            variant="ghost"
            size="sm"
            className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="w-full min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl [overflow-wrap:anywhere]">
              {item.variant_name || item.product_name}
            </h1>
            <div className="mt-1 flex min-w-0 flex-col items-start gap-2 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center">
              <p className="min-w-0 [overflow-wrap:anywhere]">
                SKU:{' '}
                <span className="font-mono font-semibold text-foreground">
                  {product?.sku || '—'}
                </span>
              </p>
              {item.variant_name && (
                <Badge
                  variant="secondary"
                  className="max-w-full whitespace-normal text-xs py-0.5 [overflow-wrap:anywhere]"
                >
                  {item.variant_name}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)]">
        {/* Left column - Product Info */}

        <Card className="min-w-0 h-fit overflow-hidden border-border/70 shadow-none">
          <div className="relative aspect-square w-full overflow-hidden bg-muted/20">
            <Image
              fill
              src={imageUrl}
              alt={item.product_name || item.variant_name || 'Product image'}
              className="object-contain"
              sizes="(max-width: 1023px) 100vw, 40vw"
            />
          </div>
          <CardHeader className="p-3 sm:p-4">
            <CardTitle className="flex items-center gap-2 text-base leading-6 sm:text-lg">
              <Package className="h-5 w-5 shrink-0 text-muted-foreground" />
              Product Details
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3 pb-3 pt-0 sm:px-4 sm:pb-4">
            <dl className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                <dt className="text-xs text-muted-foreground">Category</dt>
                <dd className="min-w-0 font-medium [overflow-wrap:anywhere]">
                  {product?.category?.name || '—'}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                <dt className="text-xs text-muted-foreground">Brand</dt>
                <dd className="min-w-0 font-medium [overflow-wrap:anywhere]">
                  {product?.brand?.name || '—'}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                <dt className="text-xs text-muted-foreground">Base price</dt>
                <dd className="font-semibold tabular-nums">
                  {product?.base_price != null ? formatCurrency(product.base_price) : '—'}
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                <dt className="text-xs text-muted-foreground">Status</dt>
                <dd className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'h-1.5 w-1.5 shrink-0 rounded-full',
                      product?.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-zinc-400',
                    )}
                  />
                  {product?.status || '—'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Right columns - Inventory stats and History logs */}
        <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
          {/* Inventory Details Card */}
          <Card className="min-w-0 overflow-hidden border-border/70 shadow-none">
            <CardHeader className="border-b p-3 sm:p-4">
              <CardTitle className="flex items-start gap-2 text-base leading-6 sm:text-lg">
                <Layers className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                Inventory Settings & Status
              </CardTitle>
            </CardHeader>
            <CardContent className="flex min-w-0 flex-col gap-4 p-3 sm:p-4">
              {/* Quantity highlights */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex min-w-0 flex-col justify-between gap-1">
                  <span className="text-xs text-muted-foreground">Total Stock</span>
                  <span className="text-2xl font-semibold tabular-nums [overflow-wrap:anywhere]">
                    {item.quantity}
                  </span>
                </div>
                <div
                  className={cn(
                    'flex min-w-0 flex-col justify-between gap-1',
                    available <= 0
                      ? 'text-red-700'
                      : available <= item.min_quantity
                        ? 'text-amber-700'
                        : 'text-emerald-700',
                  )}
                >
                  <span className="text-xs text-muted-foreground">Available</span>
                  <span className="text-2xl font-semibold tabular-nums [overflow-wrap:anywhere]">
                    {available}
                  </span>
                </div>
              </div>

              {/* Reserved and Min Threshold fields */}
              <dl className="space-y-3 border-t pt-4 text-sm">
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                  <dt className="text-xs text-muted-foreground">Reserved stock</dt>
                  <dd className="font-medium tabular-nums">{item.reserved}</dd>
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                  <dt className="text-xs text-muted-foreground">Low stock threshold</dt>
                  <dd className="font-medium tabular-nums">{item.min_quantity}</dd>
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                  <dt className="text-xs text-muted-foreground">Stock tracking</dt>
                  <dd className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-1.5 w-1.5 shrink-0 rounded-full',
                        item.is_tracking ? 'bg-emerald-500' : 'bg-zinc-400',
                      )}
                    />
                    {item.is_tracking ? 'Enabled' : 'Disabled'}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 sm:gap-3">
                  <dt className="text-xs text-muted-foreground">Last updated</dt>
                  <dd className="min-w-0 text-xs font-medium leading-5">
                    <time
                      dateTime={new Date(item.updated_at).toISOString()}
                      title={formatDate(item.updated_at, { showTime: true })}
                    >
                      {inventoryDetailDateFormatter.format(new Date(item.updated_at))}
                    </time>
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* History Logs Card */}
          <Card className="min-w-0 overflow-hidden border-border/70 shadow-none">
            <CardHeader className="border-b p-3 sm:p-4">
              <CardTitle className="flex items-start gap-2 text-base leading-6 sm:text-lg">
                <History className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                Stock Adjustment History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLogsLoading ? (
                <div className="p-6 space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : !logs || logs.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  No stock adjustments logged for this item yet.
                </div>
              ) : (
                <>
                  <div className="space-y-3 p-3 md:hidden">
                    {logs.map((log) => {
                      const isNoteOpen = expandedNotes[log.id] ?? false;
                      const actionStyle = inventoryDetailActionStyles[log.action] ?? {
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
                              <dd className="text-base font-semibold tabular-nums [overflow-wrap:anywhere]">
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
                                aria-controls={`inventory-detail-note-${log.id}`}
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
                                id={`inventory-detail-note-${log.id}`}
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
                              {inventoryDetailDateFormatter.format(new Date(log.created_at))}
                            </time>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <div className="hidden max-w-full overflow-x-auto md:block">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-muted/50 border-b border-border text-left">
                          <th className="px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                            Date / Time
                          </th>
                          <th className="px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                            Action
                          </th>
                          <th className="px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider text-right">
                            Qty Change
                          </th>
                          <th className="px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider text-right">
                            Before
                          </th>
                          <th className="px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider text-right">
                            After
                          </th>
                          <th className="px-4 py-3 font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                            Note
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {logs.map((log) => (
                          <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-muted-foreground">
                              {formatDate(log.created_at, { showTime: true })}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={cn(
                                  'inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border',
                                  getActionColor(log.action),
                                )}
                              >
                                {log.action}
                              </span>
                            </td>
                            <td
                              className={cn(
                                'px-4 py-3 text-right font-bold whitespace-nowrap',
                                log.quantity > 0 ? 'text-emerald-600' : 'text-destructive',
                              )}
                            >
                              {log.quantity > 0 ? `+${log.quantity}` : log.quantity}
                            </td>
                            <td className="px-4 py-3 text-right text-muted-foreground font-mono whitespace-nowrap">
                              {log.before_qty}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold font-mono whitespace-nowrap">
                              {log.after_qty}
                            </td>
                            <td
                              className="px-4 py-3 text-xs max-w-xs truncate text-foreground/80"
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
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
