'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
import { useProducts } from '@/app/hooks/useProduct';
import { cn, getGridClasses } from '@/lib/utils';
import { BadgePercent } from 'lucide-react';

export default function SaleProductView() {
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [visibleCount, setVisibleCount] = useState(itemsPerPage);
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

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions =
    brandsData?.data.map((brand) => ({ label: brand.name, value: brand.id })) || [];

  const { data: categoriesData } = useCategories({ limit: 100 });
  const categoryOptions =
    categoriesData?.data.map((category) => ({ label: category.name, value: category.id })) || [];

  useEffect(() => {
    setVisibleCount(itemsPerPage);
  }, [itemsPerPage]);

  let sortBy: string | undefined = 'created_at';
  let sortDir: 'asc' | 'desc' | undefined = 'desc';

  if (sortValue === 'price') {
    sortBy = 'sale_price';
    sortDir = 'asc';
  } else if (sortValue === 'price-desc') {
    sortBy = 'sale_price';
    sortDir = 'desc';
  } else if (sortValue === 'popularity') {
    sortBy = 'view_count';
    sortDir = 'desc';
  } else if (sortValue === 'date') {
    sortBy = 'created_at';
    sortDir = 'desc';
  }

  const {
    data: productsData,
    isLoading,
    isFetching,
    isError: isProductsError,
    error: productsError,
  } = useProducts({
    limit: visibleCount,
    sort_by: sortBy,
    sort: sortDir,
    on_sale: true,
    brand_id: selectedBrand || advancedFilters.brandId || undefined,
    category_id: advancedFilters.categoryId || undefined,
    is_featured: advancedFilters.isFeatured || undefined,
    in_stock_only: advancedFilters.inStockOnly || undefined,
    min_base_price: advancedFilters.minPrice ?? undefined,
    max_base_price: advancedFilters.maxPrice ?? undefined,
  });

  const products = productsData?.data || [];
  const totalItems = productsData?.pagination?.total || 0;
  const hasMore = visibleCount < totalItems;

  const handleLoadMore = () => {
    setVisibleCount((current) => current + itemsPerPage);
  };

  const handleFilterStateChange = useCallback((filters: AdvancedFilters) => {
    setAdvancedFilters(filters);
  }, []);

  const resetVisibleCount = useCallback(() => {
    setVisibleCount(itemsPerPage);
  }, [itemsPerPage]);

  const closeMoreFilters = useCallback(() => {
    setIsMoreFiltersOpen(false);
  }, []);

  const { applyFilters, isApplyingFilters } = useFilterApplication({
    isFetching,
    isError: isProductsError,
    error: productsError,
    onApply: handleFilterStateChange,
    onBeforeApply: resetVisibleCount,
    onSuccess: closeMoreFilters,
  });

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

  return (
    <div className="relative min-h-screen bg-white pb-16">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 lg:px-8">
        <h1 className="mb-4 flex items-center gap-3 text-2xl font-semibold uppercase tracking-widest text-primary-500 md:text-3xl">
          Sale
        </h1>
      </div>

      <div className="relative z-10">
        <SectionDivider title="ON SALE" icon={BadgePercent} />

        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <ProductToolbar
            currentPage={1}
            itemsPerPage={products.length}
            totalItems={totalItems}
            setItemsPerPage={setItemsPerPage}
            gridCols={gridCols}
            setGridCols={setGridCols}
            sortValue={sortValue}
            onSortSelect={setSortValue}
            brandOptions={brandOptions}
            categoryOptions={categoryOptions}
            selectedBrand={selectedBrand}
            setSelectedBrand={setSelectedBrand}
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
            priceRange={productsData?.meta?.priceRange}
            isLoading={isApplyingFilters}
            closeOnApply={false}
            applyOnClear
          />

          <div className={cn('w-full', getGridClasses(gridCols))}>
            {isLoading && products.length === 0 ? (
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
              !isLoading && (
                <EmptyState
                  title="No sale products found"
                  description="There are no discounted products available right now. Check back soon for new offers."
                  icon={BadgePercent}
                  className="col-span-full"
                />
              )
            )}
          </div>

          {products.length > 0 && hasMore && (
            <LoadMoreSection
              showing={products.length}
              total={totalItems}
              itemLabel="products"
              isLoading={isLoading}
              onClick={handleLoadMore}
            />
          )}
        </div>
      </div>
    </div>
  );
}
