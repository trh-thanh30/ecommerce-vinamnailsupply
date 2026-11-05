'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { BadgeCheck, ShoppingBag } from 'lucide-react';

import ProductToolbar from '@/app/components/products/ProductToolbar';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import EmptyState from '@/app/components/ui/EmptyState';
import ListPagination from '@/app/components/ui/ListPagination';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { useBrands } from '@/app/hooks/useBrand';
import { useFilterApplication } from '@/app/hooks/useFilterApplication';
import { useProducts } from '@/app/hooks/useProduct';
import { useTopLoaderOnFetch } from '@/app/hooks/useTopLoaderOnFetch';
import { cn, getGridClasses } from '@/lib/utils';
import BrandNavigator from './components/BrandNavigator';

const BRAND_HERO_IMAGE = '/image-category-view.jpg';

export default function BrandListView() {
  const [currentPage, setCurrentPage] = useState(1);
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
  const [sortValue, setSortValue] = useState('menu_order');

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

  useEffect(() => {
    if (window.innerWidth < 768) {
      setGridCols(2);
      setItemsPerPage(10);
    }
  }, []);

  const { data: brandsData, isLoading: isBrandsLoading } = useBrands({
    limit: 100,
    sort_by: 'name',
    sort: 'asc',
    status: 'ACTIVE',
  });
  const brands = brandsData?.data ?? [];
  const brandOptions = brands.map((brand) => ({ label: brand.name, value: brand.id }));

  const {
    data: productsData,
    isLoading,
    isFetching,
    isError: isProductsError,
    error: productsError,
  } = useProducts({
    page: currentPage,
    limit: itemsPerPage,
    has_brand: true,
    brand_id: advancedFilters.brandId || undefined,
    is_featured: advancedFilters.isFeatured || undefined,
    in_stock_only: advancedFilters.inStockOnly || undefined,
    sort_by: sortBy,
    sort: sortDir,
    min_base_price: advancedFilters.minPrice ?? undefined,
    max_base_price: advancedFilters.maxPrice ?? undefined,
  });

  useTopLoaderOnFetch(isFetching);

  const currentProducts = productsData?.data || [];
  const totalItems = productsData?.pagination.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const isPageLoading = isLoading || isBrandsLoading;

  const handleFilterStateChange = useCallback((filters: AdvancedFilters) => {
    setAdvancedFilters(filters);
  }, []);

  const resetToFirstPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  const closeMoreFilters = useCallback(() => {
    setIsMoreFiltersOpen(false);
  }, []);

  const { applyFilters, isApplyingFilters } = useFilterApplication({
    isFetching,
    isError: isProductsError,
    error: productsError,
    onApply: handleFilterStateChange,
    onBeforeApply: resetToFirstPage,
    onSuccess: closeMoreFilters,
  });

  return (
    <div className="relative min-h-screen bg-white pb-16">
      <div className="relative z-10 mb-12 flex h-70 w-full items-center justify-center overflow-hidden shadow-sm md:h-120">
        <Image
          src={BRAND_HERO_IMAGE}
          alt="Brands background"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-primary-500/10 mix-blend-multiply" />
        <div className="absolute inset-0 bg-linear-to-t from-[#fcfaf8] via-[#fcfaf8]/40 to-transparent" />

        <div className="relative z-10 mt-8 px-4 text-center">
          <span className="mb-4 inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/80 bg-white/70 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-gray-500 shadow-sm backdrop-blur-md md:px-6 md:text-sm md:tracking-[0.3em]">
            <BadgeCheck size={14} />
            Brand Collections
          </span>
          <h1 className="text-2xl font-medium uppercase tracking-tighter text-primary-500/80 drop-shadow-sm md:text-3xl lg:text-5xl">
            Shop by Brand
          </h1>
        </div>
      </div>

      <div className="relative z-10">
        <BrandNavigator brands={brands} currentSlug="" />

        <SectionDivider title="ALL PRODUCTS" icon={ShoppingBag} />

        <div id="brand-listing-top" className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <ProductToolbar
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
            totalItems={totalItems}
            setItemsPerPage={setItemsPerPage}
            gridCols={gridCols}
            setGridCols={setGridCols}
            sortValue={sortValue}
            onSortSelect={setSortValue}
            brandOptions={brandOptions}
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
            priceRange={productsData?.meta?.priceRange}
            isLoading={isApplyingFilters}
            closeOnApply={false}
            applyOnClear
          />

          <div className={cn('w-full', getGridClasses(gridCols))}>
            {isPageLoading ? (
              <div className="col-span-full">
                <ProductGridSkeleton gridCols={gridCols} count={itemsPerPage} />
              </div>
            ) : currentProducts.length > 0 ? (
              currentProducts.map((product) => (
                <ProductCardItem
                  key={product.id}
                  product={product}
                  variant={gridCols === 1 ? 'list' : 'default'}
                  className={gridCols === 1 ? 'max-w-full' : 'w-full'}
                />
              ))
            ) : (
              <EmptyState
                title="No products found"
                description="We couldn't find any products for the selected brand filters. Try adjusting your filters or checking back later."
                icon={ShoppingBag}
                className="col-span-full"
              />
            )}
          </div>

          {totalItems > 0 && (
            <div className="mt-6 sm:mt-10 flex flex-col items-center gap-4 pt-4 sm:pt-6 border-t border-primary-100">
              <ListPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                scrollTargetId="brand-listing-top"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
