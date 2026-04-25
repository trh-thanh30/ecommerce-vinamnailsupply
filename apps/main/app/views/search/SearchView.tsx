'use client';

import React, { useState, Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2, Search } from 'lucide-react';
import { cn, getGridClasses } from '@/lib/utils';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import ProductToolbar from '@/app/components/products/ProductToolbar';
import SearchBar from '@/app/components/products/SearchBar';
import EmptyState from '@/app/components/ui/EmptyState';

import { useProducts } from '@/app/hooks/useProduct';
import { useBrands } from '@/app/hooks/useBrand';
import { useCategories } from '@/app/hooks/useCategory';

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const initialSort = searchParams.get('sort') || 'menu_order';

  const [visibleCount, setVisibleCount] = useState(15);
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
  const [gridCols, setGridCols] = useState(5); // Default to 5 columns on desktop
  const [sortValue, setSortValue] = useState(initialSort);

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions = brandsData?.data.map((b) => ({ label: b.name, value: b.id })) || [];

  const { data: categoriesData } = useCategories({ limit: 100 });
  const categoryOptions = categoriesData?.data.map((c) => ({ label: c.name, value: c.id })) || [];

  // Mapping sortValue to ProductQueryParams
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
  } else if (sortValue === 'date') {
    sortBy = 'created_at';
    sortDir = 'desc';
  }

  // Reset visibleCount when query or itemsPerPage changes
  useEffect(() => {
    setVisibleCount(itemsPerPage);
  }, [query, itemsPerPage]);

  useEffect(() => {
    setSortValue(initialSort);
  }, [initialSort]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 768) {
        setGridCols(2);
        setItemsPerPage(10);
      } else if (window.innerWidth < 1024) {
        setGridCols(3);
      }
    }
  }, []);

  // Logic to fetch products from API based on query
  const { data: productsData, isLoading } = useProducts({
    limit: visibleCount,
    q: query,
    category_id: advancedFilters.categoryId || undefined,
    is_featured: advancedFilters.isFeatured || undefined,
    sort_by: sortBy,
    sort: sortDir,
    min_base_price: advancedFilters.minPrice ?? undefined,
    max_base_price: advancedFilters.maxPrice ?? undefined,
  });

  const filteredProducts = productsData?.data || [];
  const totalItems = productsData?.pagination.total || 0;

  const currentProducts = filteredProducts;

  const hasMore = visibleCount < totalItems;

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + itemsPerPage);
  };

  return (
    <div className="relative min-h-screen pb-16 bg-white">
      <div className="relative z-10 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="mb-10 text-center md:text-left flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-primary-500 uppercase tracking-widest mb-2 flex items-center justify-center md:justify-start gap-1.5">
                <Search size={14} className="text-primary-500" />
                Search Results
              </p>
              <h1 className="text-3xl md:text-5xl font-semibold text-gray-600 tracking-tight">
                {query ? (
                  <span>
                    Results for <span className="text-primary-400">&quot;{query}&quot;</span>
                  </span>
                ) : (
                  'All Products'
                )}
              </h1>
            </div>
            <p className="text-primary-400 text-sm font-medium bg-primary-50 px-4 py-2 rounded-full w-fit mx-auto md:mx-0">
              Found <span className="font-bold text-primary-500">{totalItems}</span> items
            </p>
          </div>

          {/* Quick Search on Mobile */}
          <div className="md:hidden pb-6">
            <SearchBar className="bg-white shadow-sm ring-1 ring-[#eaddcf]/80" />
          </div>

          <ProductToolbar
            currentPage={1}
            itemsPerPage={currentProducts.length}
            totalItems={totalItems}
            setItemsPerPage={setItemsPerPage}
            gridCols={gridCols}
            setGridCols={setGridCols}
            sortValue={sortValue}
            onSortSelect={setSortValue}
            brandOptions={brandOptions}
            selectedBrand={selectedBrand}
            setSelectedBrand={setSelectedBrand}
            advancedFilters={advancedFilters}
            setAdvancedFilters={setAdvancedFilters}
            onOpenAdvancedFilters={() => setIsMoreFiltersOpen(true)}
          />

          <MoreFiltersSidebar
            isOpen={isMoreFiltersOpen}
            onClose={() => setIsMoreFiltersOpen(false)}
            initialFilters={advancedFilters}
            onApply={(filters) => setAdvancedFilters(filters)}
            brandOptions={brandOptions}
            categoryOptions={categoryOptions}
            isLoading={isLoading}
          />

          {filteredProducts.length > 0 ? (
            <div className={cn('w-full', getGridClasses(gridCols))}>
              {isLoading ? (
                <div className="col-span-full">
                  <ProductGridSkeleton gridCols={gridCols} count={itemsPerPage} />
                </div>
              ) : (
                currentProducts.map((product) => (
                  <ProductCardItem
                    key={product.id}
                    product={product}
                    variant={gridCols === 1 ? 'list' : 'default'}
                    className={gridCols === 1 ? 'max-w-full' : 'w-full'}
                  />
                ))
              )}
            </div>
          ) : !isLoading ? (
            <EmptyState
              title="No results found"
              description={`We couldn't find any products matching "${query}". Try checking your spelling or using different keywords.`}
              icon={Search}
              action={{
                label: 'Continue Shopping',
                onClick: () => {
                  window.location.href = '/';
                },
              }}
            />
          ) : null}

          {filteredProducts.length > 0 && hasMore && (
            <div className="flex justify-center flex-col items-center gap-4 mt-12 ">
              <p className="text-sm font-medium text-primary-400  text-center">
                Showing {currentProducts.length} of {totalItems} products
              </p>
              <button
                onClick={handleLoadMore}
                disabled={isLoading}
                className="group relative flex items-center justify-center gap-3 bg-white border cursor-pointer border-primary-400 text-primary-400 px-12 py-4 rounded-full text-sm font-semibold uppercase tracking-[0.2em] transition-all hover:bg-primary-400 hover:text-white active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-primary-400/5 hover:shadow-primary-400/20 duration-200 "
              >
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <span>Load More</span>
                    <div className="w-1.5 h-1.5 rounded-full bg-primary-400 group-hover:bg-white transition-colors" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SearchView() {
  return (
    <Suspense
      fallback={
        <div className="pt-20">
          <ProductGridSkeleton gridCols={5} count={15} />
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}
