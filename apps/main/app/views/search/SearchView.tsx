'use client';

import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import ProductToolbar from '@/app/components/products/ProductToolbar';
import SearchBar from '@/app/components/products/SearchBar';
import EmptyState from '@/app/components/ui/EmptyState';
import LoadMoreSection from '@/app/components/ui/LoadMoreSection';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import { useBrands } from '@/app/hooks/useBrand';
import { useCategories } from '@/app/hooks/useCategory';
import { useFilterApplication } from '@/app/hooks/useFilterApplication';
import { isInvalidProductFeedCursorError, useInfiniteProducts } from '@/app/hooks/useProduct';
import {
  useProductFeedHydration,
  useProductFeedRestoration,
} from '@/app/hooks/useProductFeedSession';
import { useTopLoaderOnFetch } from '@/app/hooks/useTopLoaderOnFetch';
import { formatCompactCount } from '@/app/utils/format-count';
import { EMPTY_ADVANCED_FILTERS, hasAdvancedFilters } from '@/lib/constants/filters';
import { normalizeSearchQuery } from '@/lib/constants/search';
import type { ProductFeedSessionV1 } from '@/lib/product-feed-session';
import { cn, getGridClasses } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Search } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';

function SearchResultsContent({ noneMarginTop = false }: { noneMarginTop?: boolean }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const query = normalizeSearchQuery(searchParams.get('q') || '');
  const tagFilter = normalizeSearchQuery(searchParams.get('tag') || '');
  const categoryFilter = normalizeSearchQuery(searchParams.get('category') || '');
  const brandFilter = normalizeSearchQuery(searchParams.get('brand') || '');
  const initialSort = searchParams.get('sort') || 'menu_order';
  const metadataFilter = tagFilter
    ? { kind: 'Tag', value: tagFilter }
    : categoryFilter
      ? { kind: 'Category', value: categoryFilter }
      : brandFilter
        ? { kind: 'Brand', value: brandFilter }
        : null;
  const storageKey = `product-feed:v1:search:${encodeURIComponent(query)}:${encodeURIComponent(tagFilter)}:${encodeURIComponent(categoryFilter)}:${encodeURIComponent(brandFilter)}:${encodeURIComponent(initialSort)}`;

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
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [gridCols, setGridCols] = useState(5);
  const [sortValue, setSortValue] = useState(initialSort);
  const restoredSessionRef = useRef(false);

  const restoreSession = useCallback((session: ProductFeedSessionV1) => {
    restoredSessionRef.current = true;
    setAdvancedFilters(session.filters);
    setSelectedBrand(session.selectedBrand);
    setSortValue(session.sortValue);
    setItemsPerPage(session.itemsPerPage);
  }, []);

  const { isHydrated, restoreTarget } = useProductFeedHydration({
    storageKey,
    onRestore: restoreSession,
  });

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions =
    brandsData?.data.map((brand) => ({ label: brand.name, value: brand.id })) ?? [];

  const { data: categoriesData } = useCategories({ limit: 100 });
  const categoryOptions =
    categoriesData?.data.map((category) => ({ label: category.name, value: category.id })) ?? [];

  let sortBy: string | undefined;
  let sortDir: 'asc' | 'desc' | undefined;
  if (sortValue === 'price') {
    sortBy = 'base_price';
    sortDir = 'asc';
  } else if (sortValue === 'price-desc') {
    sortBy = 'base_price';
    sortDir = 'desc';
  } else if (sortValue === 'popularity') {
    sortBy = 'view_count';
    sortDir = 'desc';
  } else if (sortValue === 'best-selling') {
    sortBy = 'sold_count';
    sortDir = 'desc';
  } else if (sortValue === 'date') {
    sortBy = 'created_at';
    sortDir = 'desc';
  }

  const feedParams = useMemo(
    () => ({
      limit: itemsPerPage,
      q: query,
      tag_name: tagFilter || undefined,
      category_name: categoryFilter || undefined,
      brand_name: brandFilter || undefined,
      brand_id: selectedBrand || advancedFilters.brandId || undefined,
      category_id: advancedFilters.categoryId || undefined,
      is_featured: advancedFilters.isFeatured || undefined,
      in_stock_only: advancedFilters.inStockOnly || undefined,
      sort_by: sortBy,
      sort: sortDir,
      min_base_price: advancedFilters.minPrice ?? undefined,
      max_base_price: advancedFilters.maxPrice ?? undefined,
    }),
    [
      advancedFilters,
      brandFilter,
      categoryFilter,
      itemsPerPage,
      query,
      selectedBrand,
      sortBy,
      sortDir,
      tagFilter,
    ],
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
  const totalItemsLabel = formatCompactCount(totalItems);
  const priceRange = firstPage?.meta?.priceRange;
  const isInitialLoading = !isHydrated || isLoading;

  const feedState = useMemo(
    () => ({ filters: advancedFilters, selectedBrand, sortValue, itemsPerPage }),
    [advancedFilters, itemsPerPage, selectedBrand, sortValue],
  );

  const { recordLoadedPageCount, resetFeedSession, isRestoringFeed } = useProductFeedRestoration({
    storageKey,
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

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push('/product-category');
  }, [router]);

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

  const clearSearchFilters = () => {
    handleBrandChange(null);
    applyFilters(EMPTY_ADVANCED_FILTERS);
    if (metadataFilter) router.replace('/search');
  };

  const hasSelectedFilters =
    Boolean(metadataFilter) || Boolean(selectedBrand) || hasAdvancedFilters(advancedFilters);

  return (
    <div className="relative min-h-screen pb-16 bg-white">
      <div className={`relative z-10 ${noneMarginTop ? 'mt-0' : 'md:mt-16 mt-6'}`}>
        <div
          className={`max-w-7xl mx-auto ${noneMarginTop ? 'px-0' : 'px-4 sm:px-6 lg:px-8 '} w-full`}
        >
          <div className="mb-10 grid grid-cols-1 items-end gap-4 text-center md:grid-cols-[minmax(0,1fr)_auto] md:text-left">
            <div className="min-w-0 md:max-w-[calc(100vw-28rem)]">
              <button
                type="button"
                onClick={handleBack}
                className="group mb-4 inline-flex min-h-8 items-center gap-2 text-xs font-medium uppercase tracking-widest text-zinc-500 transition-colors hover:text-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2"
                aria-label="Back to previous page"
              >
                <ArrowLeft
                  size={14}
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:-translate-x-1"
                />
                Back
              </button>
              <p className="text-sm font-medium text-primary-500 uppercase tracking-widest mb-2 flex items-center justify-center md:justify-start gap-1.5">
                <Search size={14} className="text-primary-500" />
                Search Results
              </p>
              <h1
                className="break-words pb-1 text-3xl font-medium leading-[1.15] tracking-tight text-gray-600 md:text-5xl"
                title={
                  query
                    ? `Results for "${query}"`
                    : metadataFilter
                      ? `${metadataFilter.kind}: ${metadataFilter.value}`
                      : undefined
                }
              >
                {query ? (
                  <>
                    Results for <span className="text-primary-400">&quot;{query}&quot;</span>
                  </>
                ) : metadataFilter ? (
                  <>
                    {metadataFilter.kind}{' '}
                    <span className="text-primary-400">&quot;{metadataFilter.value}&quot;</span>
                  </>
                ) : (
                  'All Products'
                )}
              </h1>
            </div>
            <p
              className="inline-flex max-w-full shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-primary-50 px-5 py-2 text-center text-sm font-medium text-primary-400 mx-auto md:mx-0"
              title={`Found ${totalItems.toLocaleString()} items`}
            >
              <span className="shrink-0">Found</span>
              <span className="shrink-0 font-medium text-primary-500">{totalItemsLabel}</span>
              <span className="shrink-0">items</span>
            </p>
          </div>

          <div className="md:hidden pb-6">
            <SearchBar className="bg-white shadow-sm ring-1 ring-[#eaddcf]/80" />
          </div>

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

          {products.length > 0 && !isRestoringFeed ? (
            <div className={cn('w-full', getGridClasses(gridCols))}>
              {products.map((product) => (
                <ProductCardItem
                  key={product.id}
                  product={product}
                  variant={gridCols === 1 ? 'list' : 'default'}
                  className={gridCols === 1 ? 'max-w-full' : 'w-full'}
                />
              ))}
            </div>
          ) : isInitialLoading || isRestoringFeed ? (
            <ProductGridSkeleton gridCols={gridCols} count={itemsPerPage} />
          ) : (
            <EmptyState
              title="No results found"
              description={
                hasSelectedFilters ? (
                  query ? (
                    `No products match "${query}" with the selected filters.`
                  ) : (
                    'No products match the selected filters.'
                  )
                ) : (
                  <>
                    <span className="block">We couldn&apos;t find any products matching</span>
                    <span
                      className="mx-auto flex w-full min-w-0 max-w-full items-center justify-center font-medium"
                      title={`"${query}"`}
                    >
                      <span className="shrink-0">&quot;</span>
                      <span className="min-w-0 truncate">{query}</span>
                      <span className="shrink-0">&quot;</span>
                    </span>
                    <span className="block">
                      Try checking your spelling or using different keywords.
                    </span>
                  </>
                )
              }
              icon={Search}
              action={{
                label: hasSelectedFilters ? 'Clear Filters' : 'Continue Shopping',
                onClick: hasSelectedFilters
                  ? clearSearchFilters
                  : () => {
                      window.location.href = '/';
                    },
              }}
            />
          )}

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

export default function SearchView({ noneMarginTop }: { noneMarginTop?: boolean }) {
  return (
    <Suspense
      fallback={
        <div className="pt-20">
          <ProductGridSkeleton gridCols={5} count={15} />
        </div>
      }
    >
      <SearchResultsContent noneMarginTop={noneMarginTop} />
    </Suspense>
  );
}
