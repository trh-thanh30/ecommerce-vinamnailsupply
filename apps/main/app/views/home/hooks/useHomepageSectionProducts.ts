'use client';

import { useProducts, useProductsByIds } from '@/app/hooks/useProduct';
import type { HomepageProductSection, ProductQueryParams } from '@repo/shared';

export function useHomepageSectionProducts(
  section: HomepageProductSection,
  automaticQuery: ProductQueryParams,
) {
  const manualProductIds =
    section.selection_mode === 'MANUAL'
      ? section.selected_product_ids.slice(0, section.product_limit)
      : [];
  const usesManualMode = section.selection_mode === 'MANUAL';
  const hasManualProducts = manualProductIds.length > 0;
  const usesCategory = section.selection_mode === 'CATEGORY';
  const categoryIsAvailable = Boolean(
    section.category_id &&
    section.category?.is_active !== false &&
    section.category?.is_deleted !== true,
  );
  const categorySort = {
    LATEST: 'created_at',
    MOST_VIEWED: 'view_count',
    BEST_SELLERS: 'sold_count',
  }[section.category_sort];
  const automaticProducts = useProducts(automaticQuery, {
    enabled: !usesManualMode && !usesCategory,
  });
  const manualProducts = useProductsByIds(manualProductIds, { enabled: hasManualProducts });
  const categoryProducts = useProducts(
    {
      limit: section.product_limit,
      category_id: section.category_id ?? undefined,
      include_descendants: section.include_descendants,
      sort_by: categorySort,
      sort: 'desc',
    },
    { enabled: usesCategory && categoryIsAvailable },
  );

  if (usesManualMode) {
    return {
      data: hasManualProducts ? manualProducts.data : [],
      isLoading: hasManualProducts && manualProducts.isLoading,
      source: 'MANUAL' as const,
    };
  }

  if (usesCategory) {
    return {
      data: categoryIsAvailable ? categoryProducts.data?.data : [],
      isLoading: categoryIsAvailable && categoryProducts.isLoading,
      source: 'CATEGORY' as const,
    };
  }

  return {
    data: automaticProducts.data?.data,
    isLoading: automaticProducts.isLoading,
    source: 'DEFAULT_ALGORITHM' as const,
  };
}
