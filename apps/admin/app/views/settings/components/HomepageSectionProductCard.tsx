'use client';

import type { HomepageProductSectionProductOrigin, Product } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { ImageIcon, Pin, X } from 'lucide-react';
import Image from 'next/image';

interface HomepageSectionProductCardProps {
  product: Product;
  origin?: HomepageProductSectionProductOrigin;
  selected?: boolean;
  disabled?: boolean;
  action?: 'add' | 'remove';
  onAction?: () => void;
}

const originLabel: Record<HomepageProductSectionProductOrigin, string> = {
  PINNED: 'Manual',
  ALGORITHM: 'Algorithm',
  CATEGORY: 'Category',
};

const priceFormatter = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
});

export function HomepageSectionProductCard({
  product,
  origin,
  selected = false,
  disabled = false,
  action,
  onAction,
}: HomepageSectionProductCardProps) {
  const image = product.images[0];
  const price = product.display_price ?? product.sale_price ?? product.base_price;
  const comparePrice =
    product.display_compare_price ?? (product.sale_price !== null ? product.base_price : null);
  const outOfStock = product.quantity <= 0;

  return (
    <article
      className={cn(
        'group flex min-w-0 flex-col overflow-hidden rounded-xl border bg-background transition-all',
        'hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md',
        selected && 'border-emerald-500/50 ring-1 ring-emerald-500/15',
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
          <Badge
            variant="secondary"
            className={cn(
              'border bg-background/90 text-[10px] font-medium shadow-sm backdrop-blur',
              outOfStock && 'border-amber-300 text-amber-700',
            )}
          >
            {outOfStock ? 'Out of stock' : 'Active'}
          </Badge>
          {origin && (
            <Badge
              variant={origin === 'PINNED' ? 'default' : 'secondary'}
              className="gap-1 text-[10px] shadow-sm"
            >
              {origin === 'PINNED' && <Pin className="h-2.5 w-2.5" />}
              {originLabel[origin]}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex min-h-32 flex-1 flex-col p-3">
        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
          <span className="truncate">{product.category_name || 'Uncategorised'}</span>
          <span className="shrink-0">{product.sku || 'No SKU'}</span>
        </div>
        <h4 className="mt-1.5 line-clamp-2 text-sm font-medium leading-5">{product.name}</h4>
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
          variant={action === 'add' ? (selected ? 'secondary' : 'default') : 'ghost'}
          className={cn(
            'm-2 mt-0 h-9 rounded-lg text-xs',
            action === 'remove' &&
              'text-destructive hover:bg-destructive/10 hover:text-destructive',
          )}
          disabled={disabled}
          onClick={onAction}
        >
          {action === 'add' ? (
            selected ? (
              'Remove product'
            ) : (
              'Add product'
            )
          ) : (
            <>
              <X className="mr-1.5 h-3.5 w-3.5" />
              Remove manual product
            </>
          )}
        </Button>
      )}
    </article>
  );
}
