'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import Image from 'next/image';
import { ShoppingBag } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn, getGridClasses } from '@/lib/utils';
import SectionDivider from '@/app/components/ui/SectionDivider';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import ListPagination from '@/app/components/ui/ListPagination';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import ProductListingPageSkeleton from '@/app/components/products/ProductListingPageSkeleton';
import ProductToolbar from '@/app/components/products/ProductToolbar';
import EmptyState from '@/app/components/ui/EmptyState';
import { useProducts } from '@/app/hooks/useProduct';
import { useFilterApplication } from '@/app/hooks/useFilterApplication';
import { useDeferredPaginationScroll } from '@/app/hooks/useDeferredPaginationScroll';
import { useTopLoaderOnFetch } from '@/app/hooks/useTopLoaderOnFetch';
import ProductNotFoundState from '@/app/components/products/ProductNotFoundState';
import { flattenCategoryOptions } from '@/app/utils/category-display';

import { useCategoryBySlug, useCategories, useCategoryTree } from '@/app/hooks/useCategory';
import CategoryFilterSidebar from './components/CategoryFilterSidebar';
import SubCategoryNavigator from './components/SubCategoryNavigator';

export default function CategoryView({ slug }: { slug: string }) {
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
  const [isCategorySidebarOpen, setIsCategorySidebarOpen] = useState(true);
  const [sortValue, setSortValue] = useState('menu_order');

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
  useEffect(() => {
    if (window.innerWidth < 768) {
      setGridCols(2);
      setItemsPerPage(10);
    }
  }, []);

  const {
    data: categoryData,
    isLoading: isCategoryLoading,
    isError: isCategoryError,
  } = useCategoryBySlug(slug);
  const categoryTitle = categoryData?.name;
  const { data: categoryTree = [] } = useCategoryTree();

  const { data: subCategoriesData } = useCategories(
    { parent_id: categoryData?.id, limit: 100 },
    { enabled: !!categoryData?.id },
  );

  const subCategories = useMemo(
    () => subCategoriesData?.data.filter((cat) => cat.is_active) || [],
    [subCategoriesData],
  );

  useEffect(() => {
    if (!categoryData?.id || window.location.hash !== '#product-listing-top') {
      return;
    }

    window.requestAnimationFrame(() => {
      document.getElementById('product-listing-top')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }, [categoryData?.id]);

  const categoryOptions = useMemo(() => flattenCategoryOptions(categoryTree), [categoryTree]);

  const {
    data: productsData,
    isLoading,
    isFetching,
    isError: isProductsError,
    error: productsError,
  } = useProducts(
    {
      page: currentPage,
      limit: itemsPerPage,
      category_id: advancedFilters.categoryId || categoryData?.id,
      brand_id: advancedFilters.brandId || undefined,
      is_featured: advancedFilters.isFeatured || undefined,
      in_stock_only: advancedFilters.inStockOnly || undefined,
      sort_by: sortBy,
      sort: sortDir,
      min_base_price: advancedFilters.minPrice ?? undefined,
      max_base_price: advancedFilters.maxPrice ?? undefined,
    },
    { enabled: !!categoryData?.id && !isCategoryError },
  );

  useTopLoaderOnFetch(isFetching);

  const currentProducts = productsData?.data || [];
  const totalItems = productsData?.pagination.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const isPageLoading = isCategoryLoading || isLoading;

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

  const handlePageChange = useDeferredPaginationScroll({
    currentPage,
    isFetching,
    onPageChange: setCurrentPage,
    targetId: 'product-listing-top',
  });

  if (isCategoryLoading) {
    return <ProductListingPageSkeleton showSidebar />;
  }

  if (isCategoryError) {
    return (
      <ProductNotFoundState
        title="Category Not Found"
        message="The category you are looking for does not exist or has been removed."
        actionHref="/"
        actionLabel="Return to Home"
        className="px-8 py-3 bg-primary-400 text-white font-medium uppercase tracking-widest hover:bg-primary-500/90"
      />
    );
  }

  return (
    <div className="relative min-h-screen pb-16 bg-white">
      {/* Subtle Page Texture */}
      {/* <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.02]">
        <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/clean-textile.png')]"></div>
      </div> */}

      {/* Gorgeous Hero Banner for Category */}
      <div className="relative w-full h-70 md:h-120 flex items-center justify-center overflow-hidden mb-12  shadow-sm z-10">
        <Image
          src={categoryData?.banner_url || '/image-category-view.jpg'}
          alt={`${categoryTitle || 'Category'} Background`}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-primary-500/10 mix-blend-multiply" />
        <div className="absolute inset-0 bg-linear-to-t from-[#fcfaf8] via-[#fcfaf8]/40 to-transparent" />

        <div className="relative z-10 text-center px-4 mt-8">
          <span className="inline-block py-1.5 px-6 bg-white/70 backdrop-blur-md border  border-white/80 text-gray-500 font-medium text-sm uppercase tracking-[0.3em] mb-4 rounded-full shadow-sm">
            Premium Collection
          </span>
          <h1 className="text-2xl md:text-3xl lg:text-5xl font-medium text-primary-500/80 uppercase tracking-tighter drop-shadow-sm">
            {categoryTitle}
          </h1>
        </div>
      </div>

      {subCategories.length > 0 && (
        <SubCategoryNavigator parentSlug={slug} subCategories={subCategories} />
      )}

      <div id="product-listing-top" className="relative z-10 scroll-mt-28 md:scroll-mt-32">
        <SectionDivider
          title="ALL PRODUCTS"
          icon={ShoppingBag}
          containerClassName="max-w-[1440px]"
        />

        <div className="mx-auto flex w-full max-w-[1440px] items-start gap-0 px-4 sm:px-6 lg:px-8">
          <CategoryFilterSidebar
            activeSlug={slug}
            isOpen={isCategorySidebarOpen}
            onOpenChange={setIsCategorySidebarOpen}
          />

          <div className="min-w-0 flex-1">
            <ProductToolbar
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              totalItems={totalItems}
              setItemsPerPage={setItemsPerPage}
              gridCols={gridCols}
              setGridCols={setGridCols}
              sortValue={sortValue}
              onSortSelect={setSortValue}
              categoryOptions={categoryOptions}
              advancedFilters={advancedFilters}
              setAdvancedFilters={applyFilters}
              onOpenAdvancedFilters={() => setIsMoreFiltersOpen(true)}
            />

            <MoreFiltersSidebar
              isOpen={isMoreFiltersOpen}
              onClose={() => setIsMoreFiltersOpen(false)}
              initialFilters={advancedFilters}
              onApply={applyFilters}
              categoryOptions={categoryOptions}
              categoryTree={categoryTree}
              activeCategoryId={categoryData?.id}
              priceRange={productsData?.meta?.priceRange}
              isLoading={isApplyingFilters}
              closeOnApply={false}
              applyOnClear
            />

            {/* Product Grid matching home page ProductCard styling */}
            <div
              className={cn(
                'w-full transition-[grid-template-columns,gap] duration-300 ease-in-out [&>*]:transition-[width,transform] [&>*]:duration-300 [&>*]:ease-in-out',
                getGridClasses(gridCols),
                isCategorySidebarOpen && gridCols !== 1 && 'xl:grid-cols-4 xl:gap-3',
              )}
            >
              {isPageLoading ? (
                <div className="col-span-full">
                  <ProductGridSkeleton
                    gridCols={gridCols}
                    count={itemsPerPage}
                    gridClassName={
                      isCategorySidebarOpen && gridCols !== 1
                        ? 'xl:grid-cols-4 xl:gap-3'
                        : undefined
                    }
                  />
                </div>
              ) : currentProducts.length > 0 ? (
                currentProducts.map((product) => (
                  <motion.div
                    key={product.id}
                    layout
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className={gridCols === 1 ? 'max-w-full' : 'min-w-0'}
                  >
                    <ProductCardItem
                      product={product}
                      variant={gridCols === 1 ? 'list' : 'default'}
                      className={gridCols === 1 ? 'max-w-full' : 'w-full'}
                    />
                  </motion.div>
                ))
              ) : (
                <EmptyState
                  title="No products found"
                  description="We couldn't find any products in this category at the moment. Try adjusting
                  your filters or checking back later."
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
                  onPageChange={handlePageChange}
                  scrollOnClick={false}
                  scrollTargetId="product-listing-top"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
