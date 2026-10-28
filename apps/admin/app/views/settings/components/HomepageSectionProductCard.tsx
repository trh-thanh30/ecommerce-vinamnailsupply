'use client';

import {
  formatDate,
  type HomepageProductSectionFallback,
  type HomepageProductSectionProductOrigin,
  type Product,
} from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Ban, Check, ImageIcon, Pin, X } from 'lucide-react';
import Image from 'next/image';

interface HomepageSectionProductCardProps {
  product: Product;
  metric?: HomepageProductSectionFallback;
  origin?: HomepageProductSectionProductOrigin;
  selected?: boolean;
  excluded?: boolean;
  pendingStatus?: 'addition' | 'removal' | 'exclusion';
  willBeReplaced?: boolean;
  disabled?: boolean;
  action?: 'add' | 'remove' | 'exclude';
  actionLabel?: string;
  onAction?: () => void;
}

const priceFormatter = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
});

export function HomepageSectionProductCard({
  product,
  metric,
  selected = false,
  excluded = false,
  pendingStatus,
  willBeReplaced = false,
  disabled = false,
  action,
  actionLabel,
  onAction,
}: HomepageSectionProductCardProps) {
  const image = product.images[0];
  const price = product.display_price ?? product.sale_price ?? product.base_price;
  const comparePrice =
    product.display_compare_price ?? (product.sale_price !== null ? product.base_price : null);
  const outOfStock = product.quantity <= 0;
  const metricLabel =
    metric === 'MOST_VIEWED'
      ? 'Views'
      : metric === 'BEST_SELLERS'
        ? 'Sold'
        : metric === 'LATEST_PRODUCTS'
          ? 'Created'
          : null;
  const count = metric === 'MOST_VIEWED' ? product.view_count : product.sold_count;
  const metricValue =
    metric === 'LATEST_PRODUCTS'
      ? product.created_at && !Number.isNaN(new Date(product.created_at).getTime())
        ? formatDate(product.created_at, { month: 'short' })
        : '—'
      : typeof count === 'number' && Number.isFinite(count)
        ? count.toLocaleString('en-GB')
        : '—';
  const isPinAction =
    action === 'add' && !excluded && (!pendingStatus || pendingStatus === 'addition');

  return (
    <article
      className={cn(
        'group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-background transition-all',
        'hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md',
        selected && 'border-emerald-500/50 ring-1 ring-emerald-500/15',
        excluded && 'border-amber-500 bg-amber-50/30 ring-1 ring-amber-500/20',
        pendingStatus === 'addition' && 'border-2 border-emerald-500 bg-emerald-50/30',
        pendingStatus === 'removal' && 'border-2 border-rose-500 bg-rose-50/40 opacity-70',
        pendingStatus === 'exclusion' && 'border-2 border-amber-500 bg-amber-50/50 opacity-70',
        willBeReplaced && 'opacity-50',
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-muted/40">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 768px) 50vw, 220px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.025]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageIcon className="h-7 w-7" />
          </div>
        )}

        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-2">
          {outOfStock && <Badge variant="warning">Out of stock</Badge>}
          <div className="ml-auto flex flex-col items-end gap-1">
            {willBeReplaced && <Badge variant="secondary">Will be replaced</Badge>}
            {selected && !pendingStatus && (
              <Badge variant="success" className="gap-1">
                <Check className="h-2.5 w-2.5" />
                Selected
              </Badge>
            )}
            {excluded && !pendingStatus && (
              <Badge variant="warning" className="gap-1">
                <Ban className="h-2.5 w-2.5" />
                Excluded
              </Badge>
            )}
            {pendingStatus && (
              <Badge
                variant={
                  pendingStatus === 'addition'
                    ? 'success'
                    : pendingStatus === 'removal'
                      ? 'error'
                      : 'warning'
                }
                className="gap-1"
              >
                {pendingStatus === 'addition' ? (
                  <Check className="h-2.5 w-2.5" />
                ) : (
                  <Ban className="h-2.5 w-2.5" />
                )}
                {pendingStatus === 'addition'
                  ? 'Pending add'
                  : pendingStatus === 'removal'
                    ? 'Pending removal'
                    : 'Pending exclusion'}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="flex min-h-32 flex-1 flex-col p-3">
        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
          <span className="truncate">{product.category_name || 'Uncategorised'}</span>
          <span className="shrink-0">{product.sku || 'No SKU'}</span>
        </div>
        <h4 className="mt-1.5 line-clamp-2 text-sm font-medium leading-5">{product.name}</h4>
        {metricLabel && (
          <div className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            <span>{metricLabel}:</span>
            <span className="font-medium tabular-nums text-foreground">{metricValue}</span>
          </div>
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p className="text-sm font-semibold tabular-nums">{priceFormatter.format(price)}</p>
            {comparePrice !== null && comparePrice > price && (
              <p className="text-[11px] tabular-nums text-muted-foreground line-through">
                {priceFormatter.format(comparePrice)}
              </p>
            )}
          </div>
          <span className="text-[10px] text-muted-foreground">Stock {product.quantity}</span>
        </div>
      </div>

      {action && (
        <Button
          type="button"
          variant={pendingStatus || action === 'add' ? 'outline' : 'ghost'}
          className={cn(
            'm-2 mt-0 h-9 rounded-lg text-xs',
            action === 'remove' &&
              !pendingStatus &&
              'text-destructive hover:bg-destructive/10 hover:text-destructive',
            action === 'exclude' &&
              !pendingStatus &&
              'text-amber-700 hover:bg-amber-500/10 hover:text-amber-800',
            excluded &&
              !pendingStatus &&
              'border-amber-300 text-amber-800 hover:bg-amber-50 hover:text-amber-900',
            pendingStatus && 'bg-transparent hover:bg-transparent',
            pendingStatus === 'addition' && 'border-emerald-600 text-emerald-700',
            pendingStatus === 'removal' && 'border-rose-600 text-rose-700',
            pendingStatus === 'exclusion' && 'border-amber-500 text-amber-700',
            isPinAction &&
              'border-border bg-background text-foreground shadow-none hover:bg-surface-subtle hover:text-foreground',
            isPinAction && selected && 'bg-surface-subtle',
          )}
          disabled={disabled}
          aria-pressed={action === 'add' ? selected : undefined}
          aria-label={isPinAction && selected ? `Unpin ${product.name}` : undefined}
          title={isPinAction && selected ? 'Click to unpin' : undefined}
          onClick={onAction}
        >
          {isPinAction &&
            (selected ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
            ))}
          {actionLabel ? (
            actionLabel
          ) : action === 'add' ? (
            selected ? (
              'Remove product'
            ) : (
              'Add product'
            )
          ) : action === 'remove' ? (
            <>
              <X className="mr-1.5 h-3.5 w-3.5" />
              Remove manual product
            </>
          ) : (
            <>
              <Ban className="mr-1.5 h-3.5 w-3.5" />
              Exclude product
            </>
          )}
        </Button>
      )}
    </article>
  );
}
