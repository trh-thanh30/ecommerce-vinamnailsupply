'use client';

import { useInventoryItem, useInventoryLogs } from '@/app/features/inventory/hooks/use-inventory';
import { formatDate } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  DollarSign,
  History,
  Layers,
  Package,
  Tag,
  TrendingUp,
} from 'lucide-react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { useMemo } from 'react';

export function InventoryDetailView() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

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
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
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
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full">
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
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {item.variant_name || item.product_name}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-2">
              <span>
                SKU:{' '}
                <span className="font-mono font-semibold text-foreground">
                  {product?.sku || '—'}
                </span>
              </span>
              {item.variant_name && (
                <Badge variant="secondary" className="text-[10px] py-0">
                  {item.variant_name}
                </Badge>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-[0.6fr_1fr] gap-4">
        {/* Left column - Product Info */}

        <Card className="shadow-sm border-border  h-fit overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-center">
              <Image
                width={500}
                height={500}
                src={imageUrl}
                alt={item.product_name ?? ''}
                className="object-cover w-sm h-sm border border-gray-100  rounded-md"
              />
            </div>

            <CardTitle className="text-lg flex items-center gap-2 mt-4">
              <Package className="h-5 w-5 text-primary" />
              Product Details
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm">
            <div className="flex justify-between items-center py-2 border-b border-muted">
              <span className="text-muted-foreground font-medium">Category</span>
              {product?.category?.name ? (
                <Badge variant="outline" className="bg-gray-50 font-semibold">
                  {product.category.name}
                </Badge>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </div>
            <div className="flex justify-between items-center py-2 border-b border-muted">
              <span className="text-muted-foreground font-medium">Brand</span>
              {product?.brand?.name ? (
                <Badge
                  variant="outline"
                  className="bg-blue-50 text-blue-700 border-blue-200 font-semibold"
                >
                  {product.brand.name}
                </Badge>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </div>
            <div className="flex justify-between items-center py-2 border-b border-muted">
              <span className="text-muted-foreground font-medium">Base Price</span>
              <span className="font-semibold text-base text-foreground flex items-center">
                <DollarSign className="h-4 w-4" />
                {product?.base_price ? Number(product.base_price).toFixed(2) : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-muted">
              <span className="text-muted-foreground font-medium">Status</span>
              <Badge
                variant={product?.status === 'ACTIVE' ? 'default' : 'secondary'}
                className="text-xs uppercase"
              >
                {product?.status || '—'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Right columns - Inventory stats and History logs */}
        <div className="flex flex-col gap-6">
          {/* Inventory Details Card */}
          <Card className="shadow-sm border-border overflow-hidden">
            <CardHeader className="bg-muted/30 pb-3 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Layers className="h-5 w-5 text-primary" />
                Inventory Settings & Status
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 flex flex-col gap-6">
              {/* Quantity highlights */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-primary/5 p-4 border border-primary/10 flex flex-col justify-between">
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                    Total Stock
                  </span>
                  <span className="text-3xl font-extrabold text-primary mt-2">{item.quantity}</span>
                </div>
                <div
                  className={cn(
                    'rounded-2xl p-4 border flex flex-col justify-between',
                    available <= 0
                      ? 'bg-red-50 border-red-100 text-red-700'
                      : available <= item.min_quantity
                        ? 'bg-amber-50 border-amber-100 text-amber-700'
                        : 'bg-emerald-50 border-emerald-100 text-emerald-700',
                  )}
                >
                  <span className="text-xs font-semibold uppercase tracking-wider">Available</span>
                  <span className="text-3xl font-extrabold mt-2">{available}</span>
                </div>
              </div>

              {/* Reserved and Min Threshold fields */}
              <div className="grid gap-3 text-sm pt-2">
                <div className="flex justify-between items-center py-1.5 border-b border-muted">
                  <span className="text-muted-foreground font-medium flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    Reserved Stock
                  </span>
                  <span className="font-bold text-amber-600 text-base">{item.reserved}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-muted">
                  <span className="text-muted-foreground font-medium flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    Min Threshold (Low Stock Limit)
                  </span>
                  <span className="font-semibold text-foreground">{item.min_quantity}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-muted">
                  <span className="text-muted-foreground font-medium flex items-center gap-2">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    Stock Tracking
                  </span>
                  <Badge variant={item.is_tracking ? 'default' : 'secondary'} className="text-xs">
                    {item.is_tracking ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-muted">
                  <span className="text-muted-foreground font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    Last Updated
                  </span>
                  <span className="text-xs text-foreground font-medium">
                    {formatDate(item.updated_at, { showTime: true })}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* History Logs Card */}
          <Card className="shadow-sm border-border overflow-hidden">
            <CardHeader className="bg-muted/30 pb-3 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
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
                <div className="overflow-x-auto">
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
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
