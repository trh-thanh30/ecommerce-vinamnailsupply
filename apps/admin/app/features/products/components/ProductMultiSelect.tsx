'use client';

import { useDebounce } from '@/app/hooks/use-debounce';
import { useInfiniteProducts, useProductsByIds } from '@/app/features/products/hooks/use-products';
import type { Product } from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { cn } from '@repo/ui/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';
import { ArrowDown, ArrowUp, Check, ImageIcon, Loader2, Search, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';

interface ProductMultiSelectProps {
  value?: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  maxSelections?: number;
  status?: Product['status'];
  reorderable?: boolean;
  placeholder?: string;
  selectedProducts?: Array<Pick<Product, 'id' | 'name'>>;
}

function ProductThumbnail({ product }: { product: Product }) {
  const image = product.images[0];
  return image ? (
    <Image
      src={image}
      alt=""
      width={40}
      height={40}
      unoptimized
      className="h-10 w-10 rounded-md border bg-background object-cover"
    />
  ) : (
    <span className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted">
      <ImageIcon className="h-4 w-4 text-muted-foreground" />
    </span>
  );
}

export function ProductMultiSelect({
  value = [],
  onChange,
  disabled = false,
  maxSelections,
  status,
  reorderable = false,
  placeholder = 'Filter by product name or SKU',
  selectedProducts: initialSelectedProducts = [],
}: ProductMultiSelectProps) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 300);
  const productListRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const {
    data: productPages,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteProducts(
    {
      q: debouncedSearch || undefined,
      status,
      limit: 30,
      sort_by: 'name',
      sort: 'asc',
    },
    { enabled: !disabled },
  );
  const { data: selectedProductData = [], isLoading: isLoadingSelected } = useProductsByIds(value);

  useEffect(() => {
    const root = productListRef.current;
    const target = loadMoreRef.current;
    if (!root || !target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root, rootMargin: '0px 0px 120px 0px' },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const selectedProductById = useMemo(
    () => new Map(selectedProductData.map((product) => [product.id, product])),
    [selectedProductData],
  );
  const initialProductNameById = useMemo(
    () => new Map(initialSelectedProducts.map((product) => [product.id, product.name])),
    [initialSelectedProducts],
  );
  const availableProducts = useMemo(
    () => productPages?.pages.flatMap((page) => page.data) ?? [],
    [productPages],
  );

  const remove = (productId: string) => onChange(value.filter((id) => id !== productId));
  const add = (productId: string) => {
    if (
      value.includes(productId) ||
      (maxSelections !== undefined && value.length >= maxSelections)
    ) {
      return;
    }
    onChange([...value, productId]);
  };
  const move = (index: number, offset: -1 | 1) => {
    const target = index + offset;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target]!, next[index]!];
    onChange(next);
  };

  return (
    <div className="space-y-3 rounded-xl border bg-background p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Select products</p>
          <p className="text-xs text-muted-foreground">
            {maxSelections === undefined
              ? 'Browse or filter products, then select the products to include.'
              : `Browse or filter products, then select up to ${maxSelections}.`}
          </p>
        </div>
        <Badge variant={value.length > 0 ? 'default' : 'secondary'}>{value.length} selected</Badge>
      </div>

      {value.length > 0 && (
        <div
          className="max-h-72 overflow-y-auto overscroll-contain rounded-lg border [scrollbar-gutter:stable]"
          aria-label="Selected products"
        >
          <div className="divide-y">
            {value.map((productId, index) => {
              const product = selectedProductById.get(productId);
              return (
                <div key={productId} className="flex min-w-0 items-center gap-3 p-2">
                  <span className="w-6 shrink-0 text-center text-xs tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                  {product ? (
                    <ProductThumbnail product={product} />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-md border bg-muted">
                      <ImageIcon className="h-4 w-4 text-muted-foreground" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {product?.name ??
                        initialProductNameById.get(productId) ??
                        `Unavailable product ${productId.slice(0, 8)}`}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{product?.sku || 'No SKU'}</span>
                      {product && <Badge variant="outline">{product.status}</Badge>}
                    </div>
                  </div>
                  {reorderable && (
                    <div className="flex items-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        disabled={disabled || index === 0}
                        onClick={() => move(index, -1)}
                        aria-label={`Move ${product?.name ?? 'product'} up`}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        disabled={disabled || index === value.length - 1}
                        onClick={() => move(index, 1)}
                        aria-label={`Move ${product?.name ?? 'product'} down`}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    disabled={disabled}
                    onClick={() => remove(productId)}
                    aria-label={`Remove ${product?.name ?? 'product'}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
            {isLoadingSelected && <Skeleton className="m-2 h-10" />}
          </div>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={placeholder}
          className="pl-9"
          disabled={disabled}
        />
      </div>

      <div
        ref={productListRef}
        className="max-h-[26rem] min-h-72 overflow-y-auto overscroll-contain rounded-lg border [scrollbar-gutter:stable]"
        aria-label="Available products"
      >
        <div className="divide-y">
          {isLoading && availableProducts.length === 0 ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-14" />
              ))}
            </div>
          ) : availableProducts.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {debouncedSearch ? 'No products match this filter.' : 'No products found.'}
            </p>
          ) : (
            availableProducts.map((product) => {
              const selected = value.includes(product.id);
              const selectionLimitReached =
                maxSelections !== undefined && value.length >= maxSelections;
              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={disabled || selected || selectionLimitReached}
                  onClick={() => add(product.id)}
                  className={cn(
                    'flex w-full items-center gap-3 p-2 text-left transition-colors hover:bg-muted/60 disabled:cursor-not-allowed',
                    selected && 'bg-surface-subtle',
                    selectionLimitReached && !selected && 'opacity-50',
                  )}
                >
                  <ProductThumbnail product={product} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{product.name}</span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{product.sku || 'No SKU'}</span>
                      <Badge variant="outline">{product.status}</Badge>
                    </span>
                  </span>
                  {selected && <Check className="h-4 w-4 text-primary" />}
                </button>
              );
            })
          )}

          <div ref={loadMoreRef} className="flex min-h-12 items-center justify-center p-3">
            {isFetchingNextPage ? (
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading more products...
              </span>
            ) : hasNextPage ? (
              <span className="text-xs text-muted-foreground">Scroll to load more</span>
            ) : availableProducts.length > 0 ? (
              <span className="text-xs text-muted-foreground">
                All {availableProducts.length} matching products loaded
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
