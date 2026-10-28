'use client';

import { useInfiniteProducts, useProductsByIds } from '@/app/features/products/hooks/use-products';
import { useDebounce } from '@/app/hooks/use-debounce';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Skeleton } from '@repo/ui/skeleton';
import type { HomepageProductSectionResolvedItem } from '@repo/shared';
import { AlertTriangle, Loader2, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HomepageSectionProductCard } from './HomepageSectionProductCard';

interface HomepageSectionProductPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string[];
  onChange: (value: string[]) => void;
  persistedPinnedProductIds: string[];
  excludedProductIds: string[];
  persistedExcludedProductIds: string[];
  onExcludedProductIdsChange: (value: string[]) => void;
  currentItems: HomepageProductSectionResolvedItem[];
  maxSelections: number;
  disabled?: boolean;
}

export function HomepageSectionProductPicker({
  open,
  onOpenChange,
  value,
  onChange,
  persistedPinnedProductIds,
  excludedProductIds,
  persistedExcludedProductIds,
  onExcludedProductIdsChange,
  currentItems,
  maxSelections,
  disabled = false,
}: HomepageSectionProductPickerProps) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 300);
  const scrollRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteProducts(
    {
      q: debouncedSearch || undefined,
      status: 'ACTIVE',
      limit: 24,
      sort_by: 'name',
      sort: 'asc',
    },
    { enabled: open && !disabled },
  );

  const selectedIds = useMemo(() => new Set(value), [value]);
  const excludedIds = useMemo(() => new Set(excludedProductIds), [excludedProductIds]);
  const persistedPinnedIds = useMemo(
    () => new Set(persistedPinnedProductIds),
    [persistedPinnedProductIds],
  );
  const persistedExcludedIds = useMemo(
    () => new Set(persistedExcludedProductIds),
    [persistedExcludedProductIds],
  );
  const trackedProductIds = useMemo(
    () => [...new Set([...value, ...excludedProductIds])],
    [excludedProductIds, value],
  );
  const { data: trackedProducts = [] } = useProductsByIds(trackedProductIds, { enabled: open });
  const paginatedProducts = useMemo(() => data?.pages.flatMap((page) => page.data) ?? [], [data]);
  const products = useMemo(() => {
    const trackedIds = new Set(trackedProductIds);
    const combinedProducts = [
      ...trackedProducts,
      ...currentItems
        .map(({ product }) => product)
        .filter((product) => !trackedIds.has(product.id)),
      ...paginatedProducts.filter((product) => !trackedIds.has(product.id)),
    ];
    return combinedProducts.filter(
      (product, index, allProducts) =>
        index === allProducts.findIndex((candidate) => candidate.id === product.id),
    );
  }, [currentItems, paginatedProducts, trackedProductIds, trackedProducts]);
  const automaticIds = useMemo(
    () =>
      new Set(
        currentItems.filter(({ origin }) => origin !== 'PINNED').map(({ product }) => product.id),
      ),
    [currentItems],
  );
  const replacementProduct =
    currentItems.length >= maxSelections
      ? [...currentItems].reverse().find(({ origin }) => origin !== 'PINNED')?.product
      : undefined;
  const limitReached = value.length >= maxSelections;

  useEffect(() => {
    const root = scrollRef.current;
    const target = loadMoreRef.current;
    if (!open || !root || !target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root, rootMargin: '0px 0px 240px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, open]);

  const toggleProduct = (productId: string) => {
    if (excludedIds.has(productId)) {
      onExcludedProductIdsChange(excludedProductIds.filter((id) => id !== productId));
      return;
    }
    if (selectedIds.has(productId)) {
      onChange(value.filter((id) => id !== productId));
      return;
    }
    if (!limitReached) onChange([...value, productId]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100vw-2rem)] max-w-[86rem] flex-col gap-0 overflow-hidden p-0 sm:rounded-xl">
        <DialogHeader className="border-b px-5 py-4 pr-14 sm:px-6 sm:pr-14">
          <div>
            <DialogTitle>Choose manual products</DialogTitle>
            <DialogDescription className="mt-1">
              Manual products appear first; the selected source fills the remaining spaces.
            </DialogDescription>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {value.length} / {maxSelections} manual selected
              </Badge>
              {excludedProductIds.length > 0 && (
                <Badge variant="outline" className="border-amber-300 text-amber-800">
                  {excludedProductIds.length} excluded
                </Badge>
              )}
            </div>
          </div>
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by product name or SKU"
              className="h-11 pl-9"
            />
          </div>
          {replacementProduct && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Adding a product outside the current preview will replace the last automatic card.
                This will replace <strong>{replacementProduct.name}</strong>.
              </span>
            </div>
          )}
        </DialogHeader>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/20 p-4 [scrollbar-gutter:stable] sm:p-6"
        >
          {isLoading && products.length === 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 12 }).map((_, index) => (
                <Skeleton key={index} className="aspect-[0.68] rounded-xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex min-h-80 items-center justify-center rounded-xl border border-dashed bg-background text-center">
              <div>
                <p className="text-sm font-medium">No active products found</p>
                <p className="mt-1 text-xs text-muted-foreground">Try another name or SKU.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {products.map((product) => {
                const selected = selectedIds.has(product.id);
                const excluded = excludedIds.has(product.id);
                const alreadyAutomatic = automaticIds.has(product.id);
                const pendingRemoval = persistedPinnedIds.has(product.id) && !selected;
                const pendingExclusion = excluded && !persistedExcludedIds.has(product.id);
                const pendingAddition = selected && !persistedPinnedIds.has(product.id);
                const pendingStatus = pendingRemoval
                  ? 'removal'
                  : pendingExclusion
                    ? 'exclusion'
                    : pendingAddition
                      ? 'addition'
                      : undefined;
                const actionLabel = pendingRemoval
                  ? 'Undo removal'
                  : pendingExclusion
                    ? 'Undo exclusion'
                    : pendingAddition
                      ? 'Undo addition'
                      : selected
                        ? 'Remove product'
                        : excluded
                          ? 'Restore product'
                          : alreadyAutomatic
                            ? 'Pin product'
                            : replacementProduct
                              ? 'Add & replace'
                              : 'Add product';
                return (
                  <HomepageSectionProductCard
                    key={product.id}
                    product={product}
                    selected={selected}
                    excluded={excluded}
                    pendingStatus={pendingStatus}
                    action="add"
                    actionLabel={actionLabel}
                    disabled={disabled || (!selected && !excluded && limitReached)}
                    onAction={() => toggleProduct(product.id)}
                  />
                );
              })}
            </div>
          )}

          <div ref={loadMoreRef} className="flex min-h-16 items-center justify-center pt-4">
            {isFetchingNextPage ? (
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading more products…
              </span>
            ) : hasNextPage ? (
              <span className="text-xs text-muted-foreground">Scroll to load more</span>
            ) : products.length > 0 ? (
              <span className="text-xs text-muted-foreground">All matching products loaded</span>
            ) : null}
          </div>
        </div>

        <DialogFooter className="border-t bg-background px-5 py-4 sm:px-6">
          <Button type="button" onClick={() => onOpenChange(false)}>
            Done selecting
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
