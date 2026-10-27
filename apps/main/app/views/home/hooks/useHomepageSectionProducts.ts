'use client';

import { useProducts, useProductsByIds } from '@/app/hooks/useProduct';
import type { HomepageProductSection, ProductQueryParams } from '@repo/shared';

export function useHomepageSectionProducts(
  section: HomepageProductSection,
  automaticQuery: ProductQueryParams,
) {
  const manualProductIds = section.selected_product_ids.slice(0, section.product_limit);
  const usesManualProducts = manualProductIds.length > 0;
  const automaticProducts = useProducts(automaticQuery, { enabled: !usesManualProducts });
  const manualProducts = useProductsByIds(manualProductIds, { enabled: usesManualProducts });

  return usesManualProducts
    ? {
        data: manualProducts.data,
        isLoading: manualProducts.isLoading,
        isManual: true,
      }
    : {
        data: automaticProducts.data?.data,
        isLoading: automaticProducts.isLoading,
        isManual: false,
      };
}
