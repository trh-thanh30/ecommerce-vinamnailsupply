'use client';

import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductGridSkeleton from '@/app/components/products/ProductGridSkeleton';
import ProductListingPageSkeleton from '@/app/components/products/ProductListingPageSkeleton';
import ProductNotFoundState from '@/app/components/products/ProductNotFoundState';
import ProductToolbar from '@/app/components/products/ProductToolbar';
import EmptyState from '@/app/components/ui/EmptyState';
import ListPagination from '@/app/components/ui/ListPagination';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import SectionDivider from '@/app/components/ui/SectionDivider';
import { useCategories, useCategoryBySlug, useCategoryTree } from '@/app/hooks/useCategory';
import { useDeferredPaginationScroll } from '@/app/hooks/useDeferredPaginationScroll';
import { useFilterApplication } from '@/app/hooks/useFilterApplication';
import { useProducts } from '@/app/hooks/useProduct';
import { useTopLoaderOnFetch } from '@/app/hooks/useTopLoaderOnFetch';
import { flattenCategoryOptions } from '@/app/utils/category-display';
import { cn, getGridClasses } from '@/lib/utils';
import { type ProductQueryParams } from '@repo/shared';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import CategoryFilterSidebar from './components/CategoryFilterSidebar';
import SubCategoryNavigator from './components/SubCategoryNavigator';

export default function SubCategoryView() {
  const params = useParams();
  const slug = (params?.slug as string) || '';
  const subslug = (params?.subslug as string) || '';

  const [sortBy, setSortBy] = useState('menu_order');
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

  const {
    data: currentCategory,
    isLoading: isCategoryLoading,
    isError: isCategoryError,
  } = useCategoryBySlug(subslug || slug);
  const { data: parentCategory } = useCategoryBySlug(slug);
  const { data: categoryTree = [] } = useCategoryTree();
  const { data: childCategoriesData } = useCategories(
    { parent_id: currentCategory?.id, limit: 100 },
    { enabled: !!currentCategory?.id },
  );

  const childCategories = useMemo(
    () => childCategoriesData?.data.filter((category) => category.is_active) || [],
    [childCategoriesData],
  );
  const categoryOptions = useMemo(() => flattenCategoryOptions(categoryTree), [categoryTree]);

  useEffect(() => {
    if (!currentCategory?.id || window.location.hash !== '#product-listing-top') {
      return;
    }

    window.requestAnimationFrame(() => {
      document.getElementById('product-listing-top')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }, [currentCategory?.id]);

  const sortParams = useMemo((): Partial<ProductQueryParams> => {
    switch (sortBy) {
      case 'price':
        return { sort_by: 'sale_price', sort: 'asc' };
      case 'price-desc':
        return { sort_by: 'sale_price', sort: 'desc' };
      case 'popularity':
        return { sort_by: 'view_count', sort: 'desc' };
      case 'date':
        return { sort_by: 'created_at', sort: 'desc' };
      default:
        return { sort_by: 'created_at', sort: 'desc' };
    }
  }, [sortBy]);

  const {
    data: response,
    isLoading,
    isFetching,
    isError: isProductsError,
    error: productsError,
  } = useProducts(
    {
      page: currentPage,
      limit: itemsPerPage,
      category_id: advancedFilters.categoryId || currentCategory?.id || undefined,
      brand_id: advancedFilters.brandId || undefined,
      is_featured: advancedFilters.isFeatured || undefined,
      in_stock_only: advancedFilters.inStockOnly || undefined,
      ...sortParams,
      min_base_price: advancedFilters.minPrice ?? undefined,
      max_base_price: advancedFilters.maxPrice ?? undefined,
    },
    { enabled: !!currentCategory?.id },
  );

  useTopLoaderOnFetch(isFetching);

  const productList = response?.data || [];
  const pagination = response?.pagination;
  const totalPages = pagination?.totalPages || 1;
  const totalItems = pagination?.total || 0;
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

  useEffect(() => {
    if (window.innerWidth < 768) {
      setGridCols(2);
      setItemsPerPage(10);
    }
  }, []);

  const categoryTitle = parentCategory?.name || slug.replace(/-/g, ' ');
  const subCategoryTitle = currentCategory?.name || subslug.replace(/-/g, ' ');

  if (isCategoryLoading) {
    return <ProductListingPageSkeleton showSidebar />;
  }

  if (isCategoryError) {
    return (
      <ProductNotFoundState
        title="Category Not Found"
        message="The category you are looking for does not exist or has been removed."
        actionHref={`/product-category/${slug}`}
        actionLabel="Return to Parent Category"
        className="px-8 py-3 bg-primary-400 text-white font-medium uppercase tracking-widest hover:bg-primary-500/90"
      />
    );
  }

  return (
    <div className="relative min-h-screen pb-16 bg-white">
      {/* Hero Banner — matches parent CategoryView style */}
      <div className="relative w-full h-70 md:h-120 flex items-center justify-center overflow-hidden mb-12 shadow-sm z-10">
        <Image
          src={currentCategory?.banner_url || '/image-category-view.jpg'}
          alt={`${subCategoryTitle} Background`}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-primary-500/10 mix-blend-multiply" />
        <div className="absolute inset-0 bg-linear-to-t from-[#fcfaf8] via-[#fcfaf8]/40 to-transparent" />

        {/* Premium Floating Back Button on Mobile (<) */}
        <Link
          href={`/product-category/${slug}`}
          className="absolute top-4 left-4 z-20 md:hidden flex items-center justify-center w-9 h-9 rounded-full bg-white/80 backdrop-blur-md border border-white/90 text-primary-500 hover:bg-white transition-all shadow-sm"
          title={`Back to ${categoryTitle}`}
        >
          <ChevronLeft size={16} />
        </Link>

        <div className="relative z-10 text-center px-4 mt-8">
          <nav className="hidden md:flex items-center justify-center gap-1.5 mb-4">
            <Link
              href="/"
              className="py-1 px-3 bg-white/70 backdrop-blur-md border border-white/80 text-gray-500 font-medium text-[10px] uppercase tracking-[0.25em] rounded-full shadow-sm hover:bg-white transition-colors"
            >
              Home
            </Link>
            <ChevronRight size={10} className="text-gray-400" />
            <Link
              href={`/product-category/${slug}`}
              className="py-1 px-3 bg-white/70 backdrop-blur-md border border-white/80 text-gray-500 font-medium text-[10px] uppercase tracking-[0.25em] rounded-full shadow-sm hover:bg-white transition-colors"
            >
              {categoryTitle}
            </Link>
            <ChevronRight size={10} className="text-gray-400" />
            <span className="py-1 px-3 bg-white/90 backdrop-blur-md border border-white/80 text-primary-500 font-medium text-[10px] uppercase tracking-[0.25em] rounded-full shadow-sm">
              {subCategoryTitle}
            </span>
          </nav>
          <h1 className="text-2xl md:text-3xl lg:text-5xl font-medium text-primary-500/80 uppercase tracking-tighter drop-shadow-sm">
            {subCategoryTitle}
          </h1>
        </div>
      </div>

      {childCategories.length > 0 && (
        <SubCategoryNavigator
          parentSlug={currentCategory?.slug || subslug}
          subCategories={childCategories}
        />
      )}

      <div id="product-listing-top" className="relative z-10 scroll-mt-28 md:scroll-mt-32">
        <SectionDivider
          title="ALL PRODUCTS"
          icon={ShoppingBag}
          containerClassName="max-w-[1440px]"
        />

        <div className="mx-auto flex w-full max-w-360 items-start gap-0 px-4 sm:px-6 lg:px-8">
          <CategoryFilterSidebar
            activeSlug={subslug}
            rootSlug={slug}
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
              sortValue={sortBy}
              onSortSelect={setSortBy}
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
              activeCategoryId={currentCategory?.id}
              priceRange={response?.meta?.priceRange}
              isLoading={isApplyingFilters}
              closeOnApply={false}
              applyOnClear
            />

            {/* Product Grid */}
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
              ) : productList.length > 0 ? (
                productList.map((product) => (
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
                  description="We couldn't find any products in this sub-category. Try adjusting your filters
                  or checking back later."
                  icon={ShoppingBag}
                  className="col-span-full"
                />
              )}
            </div>

            {/* Pagination */}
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
