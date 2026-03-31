'use client';
import React, { useEffect, useState } from 'react';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductToolbar from '@/app/components/products/ProductToolbar';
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
import SectionDivider from '@/app/components/ui/SectionDivider';
import { ShoppingBag } from 'lucide-react';
import { cn, getGridClasses } from '@/lib/utils';
import { useProducts } from '@/app/hooks/useProduct';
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

export default function NewProductView() {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [gridCols, setGridCols] = useState(4);
  const [sortValue, setSortValue] = useState('date'); // Default to date (created_at desc)

  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | null>(null);
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    finishes: [],
    sizes: [],
    inStockOnly: false,
  });

  const { data: brandsData } = useBrands({ limit: 100 });
  const brandOptions = brandsData?.data.map((b) => ({ label: b.name, value: b.id })) || [];

  // Map sortValue to API parameters
  let sortBy: string | undefined = 'created_at';
  let sortDir: 'asc' | 'desc' | undefined = 'desc';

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

  const { data: productsData, isLoading } = useProducts({
    limit: itemsPerPage,
    page: currentPage,
    sort_by: sortBy,
    sort: sortDir,
    brand_id: selectedBrand || undefined,
  });

  const products = productsData?.data || [];
  const totalItems = productsData?.pagination?.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 768) {
        setGridCols(2);
      } else if (window.innerWidth < 1024) {
        setGridCols(3);
      }
    }
  }, []);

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
      {/* Header Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <h1 className="text-2xl md:text-3xl font-semibold uppercase tracking-widest text-primary-500 mb-4 flex items-center gap-3">
          NEW NAIL PRODUCTS
        </h1>
      </div>

      <div className="relative z-10">
        <SectionDivider title="NEW ARRIVALS" icon={ShoppingBag} />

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

          <div className={cn('w-full', getGridClasses(gridCols))}>
            {isLoading ? (
              <div className="col-span-full flex justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-400"></div>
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
              <div className="col-span-full py-24 text-center bg-white border border-gray-50 rounded-2xl shadow-sm">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                  <ShoppingBag size={40} className="text-gray-300" />
                </div>
                <h3 className="text-xl md:text-2xl font-semibold text-gray-900 mb-2">
                  No products found
                </h3>
                <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
                  We couldn&apos;t find any new arrivals at the moment. Try adjusting your filters
                  or checking back later.
                </p>
              </div>
            )}
          </div>

          {totalItems > 0 && (
            <div className="mt-16 flex flex-col items-center gap-4 pt-12 border-t border-gray-100">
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
