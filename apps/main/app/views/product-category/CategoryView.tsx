'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ShoppingBag } from 'lucide-react';
import { cn, getGridClasses } from '@/lib/utils';
import SectionDivider from '@/app/components/ui/SectionDivider';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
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
import ProductToolbar from '@/app/components/products/ProductToolbar';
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
  const [gridCols, setGridCols] = useState(4);
  const [sortValue, setSortValue] = useState('menu_order');

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions = brandsData?.data.map((b) => ({ label: b.name, value: b.id })) || [];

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
      sort_by: sortBy,
      sort: sortDir,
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
        <div className="absolute inset-0 bg-primary-500/10 mix-blend-multiply" />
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
        <SectionDivider title="ALL PRODUCTS" icon={ShoppingBag} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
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
            selectedBrand={selectedBrand}
            setSelectedBrand={setSelectedBrand}
            colorOptions={COLOR_OPTIONS}
            selectedColor={selectedColor}
            setSelectedColor={setSelectedColor}
            priceOptions={PRICE_OPTIONS}
            selectedPrice={selectedPrice}
            setSelectedPrice={setSelectedPrice}
            advancedFilters={advancedFilters}
            setAdvancedFilters={setAdvancedFilters}
            onOpenAdvancedFilters={() => setIsMoreFiltersOpen(true)}
          />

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
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-400"></div>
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
              <div className="col-span-full py-24 text-center bg-white border border-gray-50 rounded-2xl shadow-sm">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <ShoppingBag size={40} className="text-gray-300" />
                </div>
                <h3 className="text-xl md:text-2xl font-semibold text-gray-900 mb-2">
                  No products found
                </h3>
                <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
                  We couldn&apos;t find any products in this category at the moment. Try adjusting
                  your filters or checking back later.
                </p>
              </div>
            )}
          </div>

          {totalItems > 0 && (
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
          )}
        </div>
      </div>
    </div>
  );
}
