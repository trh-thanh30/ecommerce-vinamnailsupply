'use client';

import { usePreviewHomepageProductSection } from '@/app/features/settings/hooks/use-settings';
import type {
  HomepageProductSectionCategorySort,
  HomepageProductSectionFallback,
  HomepageProductSectionResolution,
  HomepageProductSectionSelectionMode,
} from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Skeleton } from '@repo/ui/skeleton';
import { AlertTriangle, FolderTree, Loader2, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HomepageSectionProductCard } from './HomepageSectionProductCard';
import { HomepageSectionProductPicker } from './HomepageSectionProductPicker';

interface HomepageSectionProductPreviewProps {
  selectionMode: HomepageProductSectionSelectionMode;
  fallbackStrategy: HomepageProductSectionFallback;
  categoryId: string | null;
  categorySort: HomepageProductSectionCategorySort;
  includeDescendants: boolean;
  productLimit: number;
  pinnedProductIds: string[];
  onPinnedProductIdsChange: (ids: string[]) => void;
  disabled?: boolean;
}

const sourceLabel: Record<HomepageProductSectionSelectionMode, string> = {
  DEFAULT_ALGORITHM: 'Default algorithm',
  MANUAL: 'Manual only',
  CATEGORY: 'Category products',
};

const sortLabel = {
  LATEST: 'Newest products first',
  LATEST_PRODUCTS: 'Newest products first',
  MOST_VIEWED: 'Highest view count first',
  BEST_SELLERS: 'Highest sold count first',
  NONE: 'No automatic fallback',
} as const;

export function HomepageSectionProductPreview({
  selectionMode,
  fallbackStrategy,
  categoryId,
  categorySort,
  includeDescendants,
  productLimit,
  pinnedProductIds,
  onPinnedProductIdsChange,
  disabled = false,
}: HomepageSectionProductPreviewProps) {
  const preview = usePreviewHomepageProductSection();
  const requestIdRef = useRef(0);
  const [resolution, setResolution] = useState<HomepageProductSectionResolution>();
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pinnedKey = pinnedProductIds.join(',');
  const canPreview = selectionMode !== 'CATEGORY' || Boolean(categoryId);
  const fillRule =
    selectionMode === 'MANUAL'
      ? 'Only manually selected products are shown'
      : selectionMode === 'CATEGORY'
        ? sortLabel[categorySort]
        : sortLabel[fallbackStrategy];

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    if (!canPreview) {
      setResolution(undefined);
      setError(undefined);
      setIsLoading(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setIsLoading(true);
      setError(undefined);
      void preview
        .mutateAsync({
          selection_mode: selectionMode,
          fallback_strategy: fallbackStrategy,
          category_id: categoryId,
          category_sort: categorySort,
          include_descendants: includeDescendants,
          product_limit: productLimit,
          pinned_product_ids: pinnedProductIds,
        })
        .then((data) => {
          if (requestId === requestIdRef.current) setResolution(data);
        })
        .catch((reason: unknown) => {
          if (requestId !== requestIdRef.current) return;
          setError(reason instanceof Error ? reason.message : 'Unable to preview this section');
        })
        .finally(() => {
          if (requestId === requestIdRef.current) setIsLoading(false);
        });
    }, 350);

    return () => {
      window.clearTimeout(timer);
      if (requestIdRef.current === requestId) requestIdRef.current += 1;
    };
    // pinnedKey intentionally represents the ordered ID array without recreating this request per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    canPreview,
    categoryId,
    categorySort,
    fallbackStrategy,
    includeDescendants,
    pinnedKey,
    productLimit,
    selectionMode,
  ]);

  const removePinnedProduct = (productId: string) => {
    onPinnedProductIdsChange(pinnedProductIds.filter((id) => id !== productId));
  };

  return (
    <section className="overflow-hidden rounded-xl border bg-background">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">Homepage card preview</h3>
            <Badge variant="outline" className="gap-1.5 font-normal">
              {selectionMode === 'CATEGORY' ? (
                <FolderTree className="h-3 w-3" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              {sourceLabel[selectionMode]}
            </Badge>
            <Badge variant="secondary" className="font-normal">
              {fillRule}
            </Badge>
            {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Manual products appear first. The current source fills any remaining card slots.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{resolution?.counts.pinned ?? pinnedProductIds.length} manual</span>
          <span aria-hidden="true">·</span>
          <span>{resolution?.counts.automatic ?? 0} automatic</span>
          <Badge variant="secondary">
            {resolution?.counts.total ?? 0} / {productLimit}
          </Badge>
        </div>
      </header>

      <div className="bg-muted/20 p-3 sm:p-4">
        {!canPreview ? (
          <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed bg-background p-6 text-center">
            <div>
              <FolderTree className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">Select a category to build the preview</p>
              <p className="mt-1 text-xs text-muted-foreground">
                You can still add manual products after choosing the category.
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="flex min-h-48 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <div>
              <AlertTriangle className="mx-auto h-6 w-6 text-destructive" />
              <p className="mt-2 text-sm font-medium">Preview could not be loaded</p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">{error}</p>
            </div>
          </div>
        ) : !resolution && isLoading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: Math.min(productLimit, 4) }).map((_, index) => (
              <Skeleton key={index} className="aspect-[0.68] rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {resolution?.items.map(({ product, origin }) => (
              <HomepageSectionProductCard
                key={product.id}
                product={product}
                origin={origin}
                action={origin === 'PINNED' ? 'remove' : undefined}
                disabled={disabled}
                onAction={() => removePinnedProduct(product.id)}
              />
            ))}

            <button
              type="button"
              disabled={disabled || pinnedProductIds.length >= productLimit}
              onClick={() => setPickerOpen(true)}
              className="group flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/[0.04] p-5 text-center transition-colors hover:border-emerald-500/70 hover:bg-emerald-500/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-background text-emerald-700 shadow-sm transition-transform group-hover:scale-105">
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-3 text-sm font-semibold">Add manual products</span>
              <span className="mt-1 max-w-40 text-xs leading-5 text-muted-foreground">
                Pin any active product into this section
              </span>
            </button>
          </div>
        )}

        {resolution?.items.length === 0 && !isLoading && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-dashed bg-background px-3 py-2 text-xs text-muted-foreground">
            <RefreshCw className="h-3.5 w-3.5" />
            This source currently returns no products. Add products manually or change the source.
          </div>
        )}

        {resolution && resolution.unavailable_pinned_product_ids.length > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {resolution.unavailable_pinned_product_ids.length} manual product(s) are inactive,
            deleted, or unavailable and will not appear on the homepage.
          </div>
        )}
      </div>

      <HomepageSectionProductPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        value={pinnedProductIds}
        onChange={onPinnedProductIdsChange}
        maxSelections={productLimit}
        disabled={disabled}
      />
    </section>
  );
}
