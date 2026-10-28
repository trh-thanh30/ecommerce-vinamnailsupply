'use client';

import { useInfiniteProducts, useProductsByIds } from '@/app/features/products/hooks/use-products';
import { useDebounce } from '@/app/hooks/use-debounce';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@repo/ui/alert-dialog';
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
import type {
  HomepageProductSectionFallback,
  HomepageProductSectionResolvedItem,
  Product,
} from '@repo/shared';
import { ArrowDown, Loader2, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HomepageSectionProductCard } from './HomepageSectionProductCard';
import { getHomepageReplacementProduct } from '../utils/homepage-product-replacement';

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
  metric?: HomepageProductSectionFallback;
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
  metric,
  disabled = false,
}: HomepageSectionProductPickerProps) {
  const [search, setSearch] = useState('');
  const [replacementCandidate, setReplacementCandidate] = useState<Product | null>(null);
  const replacementTriggerRef = useRef<HTMLElement | null>(null);
  const debouncedSearch = useDebounce(search.trim(), 300);
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null);
  const [loadMoreTarget, setLoadMoreTarget] = useState<HTMLDivElement | null>(null);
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
    const combinedProducts = debouncedSearch
      ? paginatedProducts
      : [...currentItems.map(({ product }) => product), ...paginatedProducts, ...trackedProducts];
    return combinedProducts.filter(
      (product, index, allProducts) =>
        index === allProducts.findIndex((candidate) => candidate.id === product.id),
    );
  }, [currentItems, debouncedSearch, paginatedProducts, trackedProducts]);
  const automaticIds = useMemo(
    () =>
      new Set(
        currentItems.filter(({ origin }) => origin !== 'PINNED').map(({ product }) => product.id),
      ),
    [currentItems],
  );
  const getReplacement = (productId: string) =>
    getHomepageReplacementProduct(
      currentItems,
      value,
      excludedProductIds,
      maxSelections,
      productId,
    );
  const replacementProduct = replacementCandidate
    ? getReplacement(replacementCandidate.id)
    : undefined;
  const limitReached = value.length >= maxSelections;

  useEffect(() => {
    if (scrollRoot) scrollRoot.scrollTop = 0;
  }, [debouncedSearch, scrollRoot]);

  useEffect(() => {
    if (!open || disabled || !hasNextPage || isFetchingNextPage || !scrollRoot || !loadMoreTarget)
      return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          void fetchNextPage({ cancelRefetch: false });
        }
      },
      { root: scrollRoot, rootMargin: '0px 0px 240px 0px' },
    );
    observer.observe(loadMoreTarget);
    return () => observer.disconnect();
  }, [disabled, fetchNextPage, hasNextPage, isFetchingNextPage, open, scrollRoot, loadMoreTarget]);

  const toggleProduct = (product: Product) => {
    if (disabled) return;
    const productId = product.id;
    if (excludedIds.has(productId)) {
      onExcludedProductIdsChange(excludedProductIds.filter((id) => id !== productId));
      return;
    }
    if (selectedIds.has(productId)) {
      onChange(value.filter((id) => id !== productId));
      return;
    }
    if (limitReached) return;
    if (getReplacement(productId)) {
      replacementTriggerRef.current =
        typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setReplacementCandidate(product);
      return;
    }
    onChange([...value, productId]);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setReplacementCandidate(null);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="inset-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:max-h-[92vh] sm:w-[calc(100vw-2rem)] sm:max-w-[86rem] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:border">
        <DialogHeader className="shrink-0 border-b px-4 py-4 pt-[max(1rem,env(safe-area-inset-top))] text-left sm:px-6 sm:pt-4">
          <div className="pr-8">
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
          <div className="relative mt-3 w-full min-w-0">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by product name or SKU"
              className="h-11 w-full pl-9"
            />
          </div>
        </DialogHeader>

        <div
          ref={setScrollRoot}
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
                const replacesProduct = getReplacement(product.id);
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
                        ? 'Pinned'
                        : excluded
                          ? 'Restore product'
                          : replacesProduct
                            ? 'Add & replace'
                            : alreadyAutomatic
                              ? 'Pin product'
                              : 'Add product';
                return (
                  <HomepageSectionProductCard
                    key={product.id}
                    product={product}
                    metric={metric}
                    selected={selected}
                    excluded={excluded}
                    pendingStatus={pendingStatus}
                    action="add"
                    actionLabel={actionLabel}
                    disabled={disabled || (!selected && !excluded && limitReached)}
                    onAction={() => toggleProduct(product)}
                  />
                );
              })}
            </div>
          )}

          <div ref={setLoadMoreTarget} className="flex min-h-16 items-center justify-center pt-4">
            {isFetchingNextPage ? (
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading more products…
              </span>
            ) : hasNextPage ? (
              <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
                Scroll down to load more products
              </span>
            ) : products.length > 0 ? (
              <span className="text-xs text-muted-foreground">All matching products loaded</span>
            ) : null}
          </div>
        </div>

        <DialogFooter className="shrink-0 border-t bg-background px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
          <Button type="button" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>
            Done selecting
          </Button>
        </DialogFooter>
      </DialogContent>
      <AlertDialog
        open={open && Boolean(replacementCandidate)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setReplacementCandidate(null);
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            replacementTriggerRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Replace a product in this section?</AlertDialogTitle>
            <AlertDialogDescription>
              {replacementProduct ? (
                <>
                  This section already contains {maxSelections} products. Adding{' '}
                  <strong>{replacementCandidate?.name}</strong> will replace{' '}
                  <strong>{replacementProduct.name}</strong>, the last automatically selected
                  product. The replaced product will remain in your catalog. Changes take effect
                  after you save sections.
                </>
              ) : (
                <>
                  Add <strong>{replacementCandidate?.name}</strong> to this section? No automatic
                  product needs to be replaced now. Changes take effect after you save sections.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={
                disabled ||
                limitReached ||
                !replacementCandidate ||
                selectedIds.has(replacementCandidate.id)
              }
              onClick={() => {
                if (
                  !disabled &&
                  !limitReached &&
                  replacementCandidate &&
                  !selectedIds.has(replacementCandidate.id)
                ) {
                  onChange([...value, replacementCandidate.id]);
                }
                setReplacementCandidate(null);
              }}
            >
              {replacementProduct ? 'Add & replace' : 'Add product'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
