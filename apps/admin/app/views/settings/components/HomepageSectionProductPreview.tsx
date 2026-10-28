'use client';

import { useProductsByIds } from '@/app/features/products/hooks/use-products';
import { usePreviewHomepageProductSection } from '@/app/features/settings/hooks/use-settings';
import type {
  HomepageProductSectionCategorySort,
  HomepageProductSectionFallback,
  HomepageProductSectionResolution,
  HomepageProductSectionSelectionMode,
} from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Skeleton } from '@repo/ui/skeleton';
import { AlertTriangle, FolderTree, Loader2, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { HomepageSectionProductCard } from './HomepageSectionProductCard';
import { HomepageSectionProductPicker } from './HomepageSectionProductPicker';
import { getHomepageDraftState } from '../utils/homepage-product-replacement';

interface HomepageSectionProductPreviewProps {
  sectionHeading: ReactNode;
  sectionActions: ReactNode;
  configuration: ReactNode;
  selectionMode: HomepageProductSectionSelectionMode;
  fallbackStrategy: HomepageProductSectionFallback;
  categoryId: string | null;
  categorySort: HomepageProductSectionCategorySort;
  includeDescendants: boolean;
  productLimit: number;
  pinnedProductIds: string[];
  persistedPinnedProductIds: string[];
  onPinnedProductIdsChange: (ids: string[]) => void;
  excludedProductIds: string[];
  persistedExcludedProductIds: string[];
  onExcludedProductIdsChange: (ids: string[]) => void;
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
  sectionHeading,
  sectionActions,
  configuration,
  selectionMode,
  fallbackStrategy,
  categoryId,
  categorySort,
  includeDescendants,
  productLimit,
  pinnedProductIds,
  persistedPinnedProductIds,
  onPinnedProductIdsChange,
  excludedProductIds,
  persistedExcludedProductIds,
  onExcludedProductIdsChange,
  disabled = false,
}: HomepageSectionProductPreviewProps) {
  const preview = usePreviewHomepageProductSection();
  const requestIdRef = useRef(0);
  const [resolution, setResolution] = useState<HomepageProductSectionResolution>();
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const persistedPinnedKey = persistedPinnedProductIds.join(',');
  const persistedExcludedKey = persistedExcludedProductIds.join(',');
  const persistedPinnedIds = new Set(persistedPinnedProductIds);
  const persistedExcludedIds = new Set(persistedExcludedProductIds);
  const pinnedIds = new Set(pinnedProductIds);
  const excludedIds = new Set(excludedProductIds);
  const pendingAdditionIds = pinnedProductIds.filter((id) => !persistedPinnedIds.has(id));
  const pendingRemovalIds = persistedPinnedProductIds.filter((id) => !pinnedIds.has(id));
  const pendingExclusionIds = excludedProductIds.filter((id) => !persistedExcludedIds.has(id));
  const pendingRestoreIds = persistedExcludedProductIds.filter((id) => !excludedIds.has(id));
  const pendingProductIds = [...new Set([...pendingAdditionIds, ...pendingRestoreIds])];
  const { data: pendingProducts = [] } = useProductsByIds(pendingProductIds);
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

    setIsLoading(true);
    setError(undefined);
    const timer = window.setTimeout(() => {
      void preview
        .mutateAsync({
          selection_mode: selectionMode,
          fallback_strategy: fallbackStrategy,
          category_id: categoryId,
          category_sort: categorySort,
          include_descendants: includeDescendants,
          product_limit: productLimit,
          pinned_product_ids: persistedPinnedProductIds,
          excluded_product_ids: persistedExcludedProductIds,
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
    // Persisted ID keys keep draft changes visible until the user explicitly saves them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    canPreview,
    categoryId,
    categorySort,
    persistedExcludedKey,
    fallbackStrategy,
    includeDescendants,
    persistedPinnedKey,
    productLimit,
    selectionMode,
  ]);

  const removePinnedProduct = (productId: string) => {
    onPinnedProductIdsChange(pinnedProductIds.filter((id) => id !== productId));
  };

  const excludeProduct = (productId: string) => {
    onExcludedProductIdsChange([...new Set([...excludedProductIds, productId])]);
  };

  const undoExclusion = (productId: string) => {
    onExcludedProductIdsChange(excludedProductIds.filter((id) => id !== productId));
  };

  const restorePinnedProduct = (productId: string) => {
    onPinnedProductIdsChange([...new Set([...pinnedProductIds, productId])]);
  };

  const resolvedProductIds = new Set(resolution?.items.map(({ product }) => product.id) ?? []);
  const pendingAddedProducts = pendingProducts.filter(
    (product) => pendingAdditionIds.includes(product.id) && !resolvedProductIds.has(product.id),
  );
  const draft = getHomepageDraftState(
    resolution?.items ?? [],
    pinnedProductIds,
    excludedProductIds,
    productLimit,
  );
  const replacedIds = new Set(draft.replacedProducts.map(({ id }) => id));
  const manualLimitReached = pinnedProductIds.length >= productLimit;
  const addManualDisabled =
    disabled || isLoading || Boolean(error) || !canPreview || manualLimitReached;

  return (
    <section className="w-full overflow-hidden bg-background">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-5 pt-2">
        <div>
          <div className="flex items-center gap-2">
            {sectionHeading}
            {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm leading-6 text-muted-foreground">
            <span>
              Source:{' '}
              <span className="font-medium text-foreground">{sourceLabel[selectionMode]}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Order: <span className="font-medium text-foreground">{fillRule}</span>
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>{draft.manual} manual</span>
            <span aria-hidden="true">·</span>
            <span>{draft.automatic} automatic</span>
            <Badge variant="secondary">{draft.total} products after saving</Badge>
            {replacedIds.size > 0 && (
              <span role="status">
                {replacedIds.size} {replacedIds.size === 1 ? 'replacement' : 'replacements'} pending
              </span>
            )}
            {pendingAdditionIds.length > 0 && (
              <Badge variant="success">+{pendingAdditionIds.length} pending</Badge>
            )}
            {pendingRemovalIds.length + pendingExclusionIds.length > 0 && (
              <Badge variant="warning">
                -{pendingRemovalIds.length + pendingExclusionIds.length} pending
              </Badge>
            )}
            {excludedProductIds.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-[11px]"
                disabled={disabled}
                onClick={() => onExcludedProductIdsChange([])}
              >
                Clear exclusions ({excludedProductIds.length})
              </Button>
            )}
          </div>
          {sectionActions}
        </div>
      </header>

      {configuration}

      <div className="border-t py-4">
        {canPreview && !error && (
          <div className="mb-3 space-y-2 sm:hidden">
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              disabled={addManualDisabled}
              aria-describedby={manualLimitReached ? 'manual-product-limit' : undefined}
              onClick={() => setPickerOpen(true)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add manual products
            </Button>
            {manualLimitReached && (
              <p id="manual-product-limit" className="text-xs text-muted-foreground">
                All {productLimit} slots are manually pinned. Unpin a product to add another.
              </p>
            )}
          </div>
        )}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: Math.min(productLimit, 5) }).map((_, index) => (
              <Skeleton key={index} className="aspect-[0.68] rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {resolution?.items.map(({ product, origin }) => {
              const willBeReplaced = replacedIds.has(product.id);
              const pendingRemoval = pendingRemovalIds.includes(product.id);
              const pendingExclusion = pendingExclusionIds.includes(product.id);
              const pendingAddition = pendingAdditionIds.includes(product.id);
              const pendingStatus = pendingRemoval
                ? 'removal'
                : pendingExclusion
                  ? 'exclusion'
                  : pendingAddition
                    ? 'addition'
                    : undefined;
              const actionLabel = willBeReplaced
                ? 'Replaced after saving'
                : pendingRemoval
                  ? 'Undo removal'
                  : pendingExclusion
                    ? 'Undo exclusion'
                    : pendingAddition
                      ? 'Undo addition'
                      : undefined;

              return (
                <HomepageSectionProductCard
                  key={product.id}
                  product={product}
                  metric={fallbackStrategy}
                  origin={origin}
                  pendingStatus={pendingStatus}
                  willBeReplaced={willBeReplaced}
                  action={pendingStatus ? 'add' : origin === 'PINNED' ? 'remove' : 'exclude'}
                  actionLabel={actionLabel}
                  disabled={disabled || willBeReplaced}
                  onAction={() => {
                    if (pendingRemoval) return restorePinnedProduct(product.id);
                    if (pendingExclusion) return undoExclusion(product.id);
                    if (pendingAddition) return removePinnedProduct(product.id);
                    return origin === 'PINNED'
                      ? removePinnedProduct(product.id)
                      : excludeProduct(product.id);
                  }}
                />
              );
            })}

            {pendingAddedProducts.map((product) => (
              <HomepageSectionProductCard
                key={`pending-${product.id}`}
                product={product}
                metric={fallbackStrategy}
                origin="PINNED"
                selected
                pendingStatus="addition"
                action="remove"
                actionLabel="Undo addition"
                disabled={disabled}
                onAction={() => removePinnedProduct(product.id)}
              />
            ))}

            <button
              type="button"
              disabled={addManualDisabled}
              onClick={() => setPickerOpen(true)}
              className="group hidden min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background p-5 text-center transition-colors hover:border-foreground/50 hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-50 sm:flex"
            >
              <span
                aria-hidden="true"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm transition-transform group-hover:scale-105"
              >
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-3 text-sm font-semibold">Add manual products</span>
              <span className="mt-1 max-w-40 text-xs leading-5 text-muted-foreground">
                {manualLimitReached
                  ? `All ${productLimit} slots are manually pinned. Unpin a product to add another.`
                  : 'Pin any active product into this section'}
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
        persistedPinnedProductIds={persistedPinnedProductIds}
        excludedProductIds={excludedProductIds}
        persistedExcludedProductIds={persistedExcludedProductIds}
        onExcludedProductIdsChange={onExcludedProductIdsChange}
        currentItems={resolution?.items ?? []}
        maxSelections={productLimit}
        metric={fallbackStrategy}
        disabled={disabled || isLoading || Boolean(error) || !canPreview}
      />
    </section>
  );
}
