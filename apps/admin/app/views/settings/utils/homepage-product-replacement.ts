import type { HomepageProductSectionResolvedItem } from '@repo/shared';

export function getHomepageDraftState(
  currentItems: HomepageProductSectionResolvedItem[],
  pinnedProductIds: string[],
  excludedProductIds: string[],
  productLimit: number,
) {
  const pinnedIds = new Set(pinnedProductIds);
  const excludedIds = new Set(excludedProductIds);
  const automaticItems = currentItems.filter(
    ({ product, origin }) =>
      origin !== 'PINNED' && !pinnedIds.has(product.id) && !excludedIds.has(product.id),
  );
  const availableSlots = Math.max(0, productLimit - pinnedIds.size);
  const visibleAutomaticItems = automaticItems.slice(0, availableSlots);
  return {
    manual: Math.min(pinnedIds.size, productLimit),
    automatic: visibleAutomaticItems.length,
    total: Math.min(productLimit, pinnedIds.size + visibleAutomaticItems.length),
    visibleAutomaticItems,
    replacedProducts: automaticItems.slice(availableSlots).map(({ product }) => product),
  };
}

/** Predict replacement from the saved source results plus the current unsaved selections. */
export function getHomepageReplacementProduct(
  currentItems: HomepageProductSectionResolvedItem[],
  pinnedProductIds: string[],
  excludedProductIds: string[],
  productLimit: number,
  candidateId: string,
) {
  const pinnedIds = new Set(pinnedProductIds);
  if (pinnedIds.has(candidateId) || pinnedIds.size >= productLimit) return undefined;

  const draft = getHomepageDraftState(
    currentItems,
    pinnedProductIds,
    excludedProductIds,
    productLimit,
  );

  if (
    draft.total < productLimit ||
    draft.visibleAutomaticItems.some(({ product }) => product.id === candidateId)
  )
    return undefined;

  return draft.visibleAutomaticItems.at(-1)?.product;
}
