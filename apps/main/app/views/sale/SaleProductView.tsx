'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BadgePercent } from 'lucide-react';
import EmptyState from '@/app/components/ui/EmptyState';
import LoadMoreSection from '@/app/components/ui/LoadMoreSection';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import ProductToolbar from '@/app/components/products/ProductToolbar';
import { useBrands } from '@/app/hooks/useBrand';
import { useCategories } from '@/app/hooks/useCategory';
import { useFilterApplication } from '@/app/hooks/useFilterApplication';
import { isInvalidProductFeedCursorError, useInfiniteProducts } from '@/app/hooks/useProduct';
import { useTopLoaderOnFetch } from '@/app/hooks/useTopLoaderOnFetch';
import {
  useProductFeedHydration,
  useProductFeedRestoration,
} from '@/app/hooks/useProductFeedSession';
import type { ProductFeedSessionV1 } from '@/lib/product-feed-session';
import { cn, getGridClasses } from '@/lib/utils';

const STORAGE_KEY = 'product-feed:v1:sale';

export default function SaleProductView() {
  const queryClient = useQueryClient();
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [gridCols, setGridCols] = useState(5);
  const [sortValue, setSortValue] = useState('date');
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    minPrice: null,
    maxPrice: null,
    inStockOnly: false,
    isFeatured: false,
    brandId: null,
    categoryId: null,
  });
  const restoredSessionRef = useRef(false);

  const restoreSession = useCallback((session: ProductFeedSessionV1) => {
    restoredSessionRef.current = true;
    setAdvancedFilters(session.filters);
    setSelectedBrand(session.selectedBrand);
    setSortValue(session.sortValue);
    setItemsPerPage(session.itemsPerPage);
  }, []);

  const { isHydrated, restoreTarget } = useProductFeedHydration({
    storageKey: STORAGE_KEY,
    onRestore: restoreSession,
  });

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions =
    brandsData?.data.map((brand) => ({ label: brand.name, value: brand.id })) ?? [];

  const { data: categoriesData } = useCategories({ limit: 100 });
  const categoryOptions =
    categoriesData?.data.map((category) => ({ label: category.name, value: category.id })) ?? [];

  let sortBy = 'created_at';
  let sortDir: 'asc' | 'desc' = 'desc';
  if (sortValue === 'price') {
    sortBy = 'sale_price';
    sortDir = 'asc';
  } else if (sortValue === 'price-desc') {
    sortBy = 'sale_price';
  } else if (sortValue === 'popularity') {
    sortBy = 'view_count';
  }

  const feedParams = useMemo(
    () => ({
      limit: itemsPerPage,
      sort_by: sortBy,
      sort: sortDir,
      on_sale: true,
      brand_id: selectedBrand || advancedFilters.brandId || undefined,
      category_id: advancedFilters.categoryId || undefined,
      is_featured: advancedFilters.isFeatured || undefined,
      in_stock_only: advancedFilters.inStockOnly || undefined,
      min_base_price: advancedFilters.minPrice ?? undefined,
      max_base_price: advancedFilters.maxPrice ?? undefined,
    }),
    [advancedFilters, itemsPerPage, selectedBrand, sortBy, sortDir],
  );

  const {
    data: productsData,
    isLoading,
    isFetching,
    isError: isProductsError,
    error: productsError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteProducts(feedParams, { enabled: isHydrated });

  useTopLoaderOnFetch(isFetching);

  const products = productsData?.pages.flatMap((page) => page.data) ?? [];
  const firstPage = productsData?.pages[0];
  const totalItems = firstPage?.pagination.total ?? 0;
  const priceRange = firstPage?.meta?.priceRange;
  const isInitialLoading = !isHydrated || isLoading;

  const feedState = useMemo(
    () => ({ filters: advancedFilters, selectedBrand, sortValue, itemsPerPage }),
    [advancedFilters, itemsPerPage, selectedBrand, sortValue],
  );

  const { recordLoadedPageCount, resetFeedSession, isRestoringFeed } = useProductFeedRestoration({
    storageKey: STORAGE_KEY,
    state: feedState,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    loadedPageCount: productsData?.pages.length ?? 0,
    renderedItemCount: products.length,
    restoreTarget,
    enabled: isHydrated,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.innerWidth < 768) {
      setGridCols(2);
      if (!restoredSessionRef.current) setItemsPerPage(10);
    } else if (window.innerWidth < 1024) {
      setGridCols(3);
    }
  }, []);

  useEffect(() => {
    if (!isFetchNextPageError || !isInvalidProductFeedCursorError(productsError)) return;

    resetFeedSession();
    void queryClient.resetQueries({
      queryKey: ['products', 'feed', feedParams],
      exact: true,
    });
  }, [feedParams, isFetchNextPageError, productsError, queryClient, resetFeedSession]);

  const handleLoadMore = useCallback(async () => {
    const result = await fetchNextPage();
    if (!result.isError && result.data) {
      recordLoadedPageCount(result.data.pages.length);
    }
  }, [fetchNextPage, recordLoadedPageCount]);

  const handleFilterStateChange = useCallback((filters: AdvancedFilters) => {
    setAdvancedFilters(filters);
  }, []);

  const closeMoreFilters = useCallback(() => {
    setIsMoreFiltersOpen(false);
  }, []);

  const { applyFilters, isApplyingFilters } = useFilterApplication({
    isFetching,
    isError: isProductsError,
    error: productsError,
    onApply: handleFilterStateChange,
    onBeforeApply: resetFeedSession,
    onSuccess: closeMoreFilters,
  });

  const handleItemsPerPageChange = useCallback(
    (value: number) => {
      resetFeedSession();
      setItemsPerPage(value);
    },
    [resetFeedSession],
  );

  const handleSortChange = useCallback(
    (value: string) => {
      resetFeedSession();
      setSortValue(value);
    },
    [resetFeedSession],
  );

  const handleBrandChange = useCallback(
    (value: string | null) => {
      resetFeedSession();
      setSelectedBrand(value);
    },
    [resetFeedSession],
  );

  return (
    <div className="relative min-h-screen bg-white pb-16">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 lg:px-8">
        <h1 className="mb-4 flex items-center gap-3 text-2xl font-medium uppercase tracking-widest text-primary-500 md:text-3xl">
          Sale
        </h1>
      </div>

      <div className="relative z-10">
        <SectionDivider title="ON SALE" icon={BadgePercent} />

        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <ProductToolbar
            currentPage={1}
            itemsPerPage={products.length || itemsPerPage}
            totalItems={totalItems}
            setItemsPerPage={handleItemsPerPageChange}
            gridCols={gridCols}
            setGridCols={setGridCols}
            sortValue={sortValue}
            onSortSelect={handleSortChange}
            brandOptions={brandOptions}
            categoryOptions={categoryOptions}
            selectedBrand={selectedBrand}
            setSelectedBrand={handleBrandChange}
            advancedFilters={advancedFilters}
            setAdvancedFilters={applyFilters}
            onOpenAdvancedFilters={() => setIsMoreFiltersOpen(true)}
          />

          <MoreFiltersSidebar
            isOpen={isMoreFiltersOpen}
            onClose={() => setIsMoreFiltersOpen(false)}
            initialFilters={advancedFilters}
            onApply={applyFilters}
            brandOptions={brandOptions}
            categoryOptions={categoryOptions}
            priceRange={priceRange}
            isLoading={isApplyingFilters}
            closeOnApply={false}
            applyOnClear
          />

          <div className={cn('w-full', getGridClasses(gridCols))}>
            {isInitialLoading || isRestoringFeed ? (
              <div className="col-span-full">
                <ProductGridSkeleton gridCols={gridCols} count={itemsPerPage} />
              </div>
            ) : products.length > 0 ? (
              products.map((product) => (
                <ProductCardItem
                  key={product.id}
                  product={product}
                  variant={gridCols === 1 ? 'list' : 'default'}
                  className={gridCols === 1 ? 'max-w-full' : 'w-full'}
                />
              ))
            ) : (
              <EmptyState
                title="No sale products found"
                description="There are no discounted products available right now. Check back soon for new offers."
                icon={BadgePercent}
                className="col-span-full"
              />
            )}
          </div>

          {products.length > 0 && !isRestoringFeed && hasNextPage && (
            <LoadMoreSection
              showing={products.length}
              total={totalItems}
              itemLabel="products"
              isLoading={isFetchingNextPage}
              idleLabel={isFetchNextPageError ? 'Retry' : 'Load More'}
              onClick={handleLoadMore}
            />
          )}
        </div>
      </div>
    </div>
  );
}
