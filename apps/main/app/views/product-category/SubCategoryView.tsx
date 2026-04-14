'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ChevronRight, SlidersHorizontal, ShoppingBag } from 'lucide-react';
import { cn, getGridClasses } from '@/lib/utils';
import SortSelect from '@/app/components/ui/SortSelect';
import QuickFilterDropdown from '@/app/components/ui/QuickFilterDropdown';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import ViewAsSelector from '@/app/components/ui/ViewAsSelector';
import ItemsPerPageSelector from '@/app/components/ui/ItemsPerPageSelector';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import EmptyState from '@/app/components/ui/EmptyState';
import { Skeleton } from '@repo/ui/skeleton';

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';
import ShowingResults from '@/app/components/ui/ShowingResults';

import { type ProductQueryParams } from '@repo/shared';
import { useProducts } from '@/app/hooks/useProduct';
import { useBrands } from '@/app/hooks/useBrand';
import { useCategories } from '@/app/hooks/useCategory';

export default function SubCategoryView() {
  const params = useParams();
  const slug = (params?.slug as string) || '';
  const subslug = (params?.subslug as string) || '';

  const [sortBy, setSortBy] = useState('menu_order');
  const [currentPage, setCurrentPage] = useState(1);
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

  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [gridCols, setGridCols] = useState(3);

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions = brandsData?.data.map((b) => ({ label: b.name, value: b.id })) || [];

  const { data: categoriesData } = useCategories({ limit: 100 });
  const categoryOptions = categoriesData?.data.map((c) => ({ label: c.name, value: c.id })) || [];

  // Map local sorting to API parameters
  const getSortParams = (): Partial<ProductQueryParams> => {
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
  };

  const { data: response, isLoading } = useProducts({
    page: currentPage,
    limit: itemsPerPage,
    category_name: subslug || slug,
    brand_id: selectedBrand || advancedFilters.brandId || undefined,
    category_id: advancedFilters.categoryId || undefined,
    is_featured: advancedFilters.isFeatured || undefined,
    ...getSortParams(),
    min_base_price: advancedFilters.minPrice ?? undefined,
    max_base_price: advancedFilters.maxPrice ?? undefined,
  });

  const productList = response?.data || [];
  const pagination = response?.pagination;
  const totalPages = pagination?.totalPages || 1;
  const totalItems = pagination?.total || 0;

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setGridCols(2);
    }
  }, []);

  const categoryTitle = slug.replace(/-/g, ' ').toUpperCase();
  const subCategoryTitle = subslug.replace(/-/g, ' ').toUpperCase();

  const renderPageButtons = () => {
    const buttons = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
        buttons.push(
          <PaginationItem key={i}>
            <PaginationLink onClick={() => setCurrentPage(i)} isActive={currentPage === i}>
              {i}
            </PaginationLink>
          </PaginationItem>,
        );
      } else if (i === currentPage - 2 || i === currentPage + 2) {
        buttons.push(
          <PaginationItem key={i}>
            <PaginationEllipsis />
          </PaginationItem>,
        );
      }
    }
    return buttons;
  };

  return (
    <div className="relative min-h-screen pb-16 bg-white">
      {/* Hero Banner for Sub-Category */}
      <div className="relative w-full h-50 md:h-70 flex items-center justify-center overflow-hidden mb-8 md:mb-12 rounded-b-4xl md:rounded-b-[3rem] shadow-sm z-10">
        <Image
          src="https://images.unsplash.com/photo-1604902396830-aca29e19b067?q=80&w=2000&auto=format&fit=crop"
          alt={`${subCategoryTitle} Background`}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0 bg-linear-to-t from-[#fcfaf8] via-transparent to-transparent" />

        <div className="relative z-10 text-center px-4 mt-4">
          <nav className="flex items-center justify-center gap-2 text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] text-white/90 mb-4">
            <Link href="/" className="hover:text-primary-400 transition-colors">
              Home
            </Link>
            <ChevronRight size={10} />
            <Link
              href={`/product-category/${slug}`}
              className="hover:text-primary-400 transition-colors"
            >
              {categoryTitle}
            </Link>
            <ChevronRight size={10} />
            <span className="text-white">{subCategoryTitle}</span>
          </nav>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-black text-white uppercase tracking-tighter drop-shadow-md">
            {subCategoryTitle}
          </h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* New Shopify-style Box Toolbar */}
        <div className="bg-white border border-gray-400/60 rounded-2xl shadow-sm mb-8">
          {/* Top Row: Showing & Display Controls */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5 md:px-8 md:py-5">
            <ShowingResults
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              totalItems={totalItems}
              className="w-full md:w-auto justify-center md:justify-start"
              textClassName="text-primary-400"
            />
            <div className="w-full md:w-auto overflow-visible">
              {/* Desktop Controls */}
              <div className="hidden md:flex items-center justify-end gap-4 min-w-max pb-2 md:pb-0">
                <ViewAsSelector current={gridCols} onChange={setGridCols} />
                <div className="h-6 w-px bg-zinc-200" />
                <ItemsPerPageSelector value={itemsPerPage} onChange={setItemsPerPage} />
                <div className="h-6 w-px bg-zinc-200" />
                <SortSelect value={sortBy} onSelect={setSortBy} />
              </div>

              {/* Mobile Controls */}
              <div className="flex md:hidden items-center justify-between w-full pb-2">
                <button
                  onClick={() => setIsMoreFiltersOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white border border-primary-400 px-3 py-1.5 hover:cursor-pointer transition-all shadow-sm text-sm font-semibold text-primary-400"
                >
                  <SlidersHorizontal size={14} />
                </button>

                <ViewAsSelector current={gridCols} onChange={setGridCols} />

                <SortSelect value={sortBy} onSelect={setSortBy} />
              </div>
            </div>
          </div>

          {/* Separator Line */}
          <div className="h-px bg-[#eaddcf]/40 mx-5 md:mx-8 hidden md:block" />

          {/* Bottom Row: Quick Filters */}
          <div className="hidden md:flex flex-wrap items-center gap-2 p-5 md:px-8 md:py-5">
            <button
              onClick={() => setIsMoreFiltersOpen(true)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-300 shadow-sm mr-2
                ${
                  advancedFilters.minPrice !== null ||
                  advancedFilters.maxPrice !== null ||
                  advancedFilters.inStockOnly ||
                  advancedFilters.isFeatured ||
                  advancedFilters.brandId ||
                  advancedFilters.categoryId
                    ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 shadow-md shadow-zinc-900/10'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                }
              `}
            >
              <SlidersHorizontal
                size={14}
                className={
                  advancedFilters.minPrice !== null ||
                  advancedFilters.maxPrice !== null ||
                  advancedFilters.inStockOnly ||
                  advancedFilters.isFeatured ||
                  advancedFilters.brandId ||
                  advancedFilters.categoryId
                    ? 'text-zinc-300'
                    : 'text-zinc-400'
                }
              />
              Filters
              {(advancedFilters.minPrice !== null ? 1 : 0) +
                (advancedFilters.maxPrice !== null ? 1 : 0) +
                (advancedFilters.inStockOnly ? 1 : 0) +
                (advancedFilters.isFeatured ? 1 : 0) +
                (advancedFilters.brandId ? 1 : 0) +
                (advancedFilters.categoryId ? 1 : 0) >
                0 && (
                <span className="ml-1 bg-white text-zinc-900 w-4 h-4 flex items-center justify-center rounded-full text-[10px] font-bold">
                  {(advancedFilters.minPrice !== null ? 1 : 0) +
                    (advancedFilters.maxPrice !== null ? 1 : 0) +
                    (advancedFilters.inStockOnly ? 1 : 0) +
                    (advancedFilters.isFeatured ? 1 : 0) +
                    (advancedFilters.brandId ? 1 : 0) +
                    (advancedFilters.categoryId ? 1 : 0)}
                </span>
              )}
            </button>

            <QuickFilterDropdown
              label="Brand"
              options={brandOptions}
              selectedValue={selectedBrand}
              onSelect={setSelectedBrand}
            />

            {(selectedBrand ||
              advancedFilters.minPrice !== null ||
              advancedFilters.maxPrice !== null ||
              advancedFilters.isFeatured ||
              advancedFilters.brandId ||
              advancedFilters.categoryId ||
              advancedFilters.inStockOnly) && (
              <button
                onClick={() => {
                  setSelectedBrand(null);
                  setAdvancedFilters({
                    minPrice: null,
                    maxPrice: null,
                    inStockOnly: false,
                    isFeatured: false,
                    brandId: null,
                    categoryId: null,
                  });
                }}
                className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 ml-2 whitespace-nowrap transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        <MoreFiltersSidebar
          isOpen={isMoreFiltersOpen}
          onClose={() => setIsMoreFiltersOpen(false)}
          initialFilters={advancedFilters}
          onApply={(filters) => setAdvancedFilters(filters)}
          brandOptions={brandOptions}
          categoryOptions={categoryOptions}
          isLoading={isLoading}
        />

        {/* Product Grid */}
        <div className={cn('w-full', getGridClasses(gridCols))}>
          {isLoading ? (
            Array.from({ length: itemsPerPage }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))
          ) : productList.length > 0 ? (
            productList.map((product) => (
              <ProductCardItem
                key={product.id}
                product={product}
                variant={gridCols === 1 ? 'list' : 'default'}
                className={gridCols === 1 ? 'max-w-full' : ''}
              />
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
          <div className="mt-16 flex flex-col items-center gap-4 pt-12 border-t border-gray-400/50">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
              Page {currentPage} of {totalPages}
            </p>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className={currentPage === 1 ? 'opacity-30 cursor-not-allowed' : ''}
                  />
                </PaginationItem>

                {renderPageButtons()}

                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className={currentPage === totalPages ? 'opacity-30 cursor-not-allowed' : ''}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>
    </div>
  );
}
