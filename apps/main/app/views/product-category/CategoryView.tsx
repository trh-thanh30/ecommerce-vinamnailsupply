'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { cn, getGridClasses } from '@/lib/utils';
import SectionDivider from '@/app/components/ui/SectionDivider';
import SortSelect from '@/app/components/ui/SortSelect';
import QuickFilterDropdown from '@/app/components/ui/QuickFilterDropdown';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import ViewAsSelector from '@/app/components/ui/ViewAsSelector';
import ItemsPerPageSelector from '@/app/components/ui/ItemsPerPageSelector';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ShowingResults from '@/app/components/ui/ShowingResults';
import { useProducts } from '@/app/hooks/useProduct';
import { useCategoryBySlug } from '@/app/hooks/useCategory';
import { useBrands } from '@/app/hooks/useBrand';

const COLOR_OPTIONS = [
  { label: 'Red', value: 'red', colorHex: '#ef4444' },
  { label: 'Pink', value: 'pink', colorHex: '#ec4899' },
  { label: 'Nude', value: 'nude', colorHex: '#fcd34d' },
  { label: 'Black', value: 'black', colorHex: '#000000' },
  { label: 'White', value: 'white', colorHex: '#ffffff' },
];

const PRICE_OPTIONS = [
  { label: 'Under £10', value: 'under-10' },
  { label: '£10 - £20', value: '10-20' },
  { label: 'Over £20', value: 'over-20' },
];

export default function CategoryView({ slug }: { slug: string }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | null>(null);

  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    finishes: [],
    sizes: [],
    inStockOnly: false,
  });

  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [gridCols, setGridCols] = useState(3);

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions = brandsData?.data.map((b) => ({ label: b.name, value: b.id })) || [];

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setGridCols(2);
    }
  }, []);

  const { data: categoryData } = useCategoryBySlug(slug);
  const categoryTitle = categoryData?.name || slug?.replace(/-/g, ' ').toUpperCase();

  const { data: productsData, isLoading } = useProducts(
    {
      limit: itemsPerPage,
      page: currentPage,
      category_id: categoryData?.id,
      brand_id: selectedBrand || undefined,
    },
    {
      enabled: !!categoryData?.id,
    },
  );

  const currentProducts = productsData?.data || [];
  const totalItems = productsData?.pagination.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const renderPageButtons = () => {
    const buttons: React.ReactNode[] = [];
    if (totalPages <= 1) return buttons;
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
      {/* Subtle Page Texture */}
      {/* <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.02]">
        <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/clean-textile.png')]"></div>
      </div> */}

      {/* Gorgeous Hero Banner for Category */}
      <div className="relative w-full h-70 md:h-120 flex items-center justify-center overflow-hidden mb-12  shadow-sm z-10">
        <Image
          src="/image-category-view.jpg"
          alt={`${categoryTitle} Background`}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-color-primary-500/10 mix-blend-multiply" />
        <div className="absolute inset-0 bg-linear-to-t from-[#fcfaf8] via-[#fcfaf8]/40 to-transparent" />

        <div className="relative z-10 text-center px-4 mt-8">
          <span className="inline-block py-1.5 px-6 bg-white/70 backdrop-blur-md border  border-white/80 text-gray-500 font-semibold text-sm uppercase tracking-[0.3em] mb-4 rounded-full shadow-sm">
            Premium Collection
          </span>
          <h1 className="text-2xl md:text-3xl lg:text-5xl font-semibold text-primary-500/80 uppercase tracking-tighter drop-shadow-sm">
            {categoryTitle}
          </h1>
        </div>
      </div>

      <div className="relative z-10">
        {/* <SectionDivider title={`${categoryTitle} BY BRAND`} icon={LayoutGrid} /> */}

        {/* <HighlightCategory
          items={BRANDS.map((brand) => ({
            ...brand,
            href: `/product-category/${slug}/${brand.name.toLowerCase().replace(/\s+/g, '-')}`,
          }))}
          backgroundColor="transparent"
          className="py-0 mb-4 md:mb-8"
          gridCols={6}
          textAlign="center"
        />

        <SectionDivider title="CORE ESSENTIALS" icon={Sparkles} />

        <HighlightCategory
          items={ESSENTIALS.map((item) => ({
            ...item,
            href: `/product-category/${slug}/${item.name.toLowerCase().replace(/\s+/g, '-')}`,
          }))}
          backgroundColor="transparent"
          className="py-0 mb-4 md:mb-8"
          gridCols={6}
          textAlign="center"
        /> */}

        <SectionDivider title="ALL PRODUCTS" icon={ShoppingBag} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          {/* New Shopify-style Box Toolbar */}
          <div className="bg-white  rounded-md border border-gray-100 shadow-xs mb-8">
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
                  <SortSelect
                    value="menu_order"
                    onSelect={(v) => console.log('Sort changed to:', v)}
                  />
                </div>

                {/* Mobile Controls */}
                <div className="flex md:hidden items-center justify-between w-full pb-2">
                  <button
                    onClick={() => setIsMoreFiltersOpen(true)}
                    className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-zinc-800 bg-white px-3 py-1.5 rounded-full border border-zinc-200 shadow-sm"
                  >
                    <SlidersHorizontal size={14} />
                    Filter
                  </button>

                  <ViewAsSelector current={gridCols} onChange={setGridCols} />

                  <SortSelect
                    value="menu_order"
                    onSelect={(v) => console.log('Sort changed to:', v)}
                  />
                </div>
              </div>
            </div>

            {/* Separator Line Inside the Box */}
            <div className="h-px bg-[#eaddcf]/40 mx-5 md:mx-8 hidden md:block" />

            {/* Bottom Row: Quick Filters */}
            <div className="hidden md:flex flex-wrap items-center gap-2 p-5 md:px-8 md:py-5">
              <QuickFilterDropdown
                label="Brand"
                options={brandOptions}
                selectedValue={selectedBrand}
                onSelect={setSelectedBrand}
              />
              <QuickFilterDropdown
                label="Color"
                options={COLOR_OPTIONS}
                selectedValue={selectedColor}
                onSelect={setSelectedColor}
                isColorMode
              />
              <QuickFilterDropdown
                label="Price"
                options={PRICE_OPTIONS}
                selectedValue={selectedPrice}
                onSelect={setSelectedPrice}
              />

              <button
                onClick={() => setIsMoreFiltersOpen(true)}
                className={`hidden md:inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-sm
                  ${
                    advancedFilters.finishes.length > 0 ||
                    advancedFilters.sizes.length > 0 ||
                    advancedFilters.inStockOnly
                      ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300'
                  }
                `}
              >
                <SlidersHorizontal
                  size={14}
                  className={
                    advancedFilters.finishes.length > 0 ||
                    advancedFilters.sizes.length > 0 ||
                    advancedFilters.inStockOnly
                      ? 'text-zinc-300'
                      : 'text-zinc-500'
                  }
                />
                Filters
                {(advancedFilters.finishes.length > 0 ||
                  advancedFilters.sizes.length > 0 ||
                  advancedFilters.inStockOnly) && (
                  <span className="ml-1 bg-white text-zinc-900 w-4 h-4 flex items-center justify-center rounded-full text-[10px] font-bold">
                    {(advancedFilters.finishes.length > 0 ? 1 : 0) +
                      (advancedFilters.sizes.length > 0 ? 1 : 0) +
                      (advancedFilters.inStockOnly ? 1 : 0)}
                  </span>
                )}
              </button>

              {(selectedBrand ||
                selectedColor ||
                selectedPrice ||
                advancedFilters.finishes.length > 0 ||
                advancedFilters.sizes.length > 0 ||
                advancedFilters.inStockOnly) && (
                <button
                  onClick={() => {
                    setSelectedBrand(null);
                    setSelectedColor(null);
                    setSelectedPrice(null);
                    setAdvancedFilters({ finishes: [], sizes: [], inStockOnly: false });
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
          />

          {/* Product Grid matching home page ProductCard styling */}
          <div className={cn('w-full', getGridClasses(gridCols))}>
            {isLoading ? (
              <div className="col-span-full flex justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-color-primary-400"></div>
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

          <div className="mt-16 flex flex-col items-center gap-4 pt-12">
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
        </div>
      </div>
    </div>
  );
}
