'use client';
import React, { useEffect, useState } from 'react';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import ProductToolbar from '@/app/components/products/ProductToolbar';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import EmptyState from '@/app/components/ui/EmptyState';

import SectionDivider from '@/app/components/ui/SectionDivider';
import { ShoppingBag, Loader2 } from 'lucide-react';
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
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [visibleCount, setVisibleCount] = useState(itemsPerPage);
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

  // Reset visibleCount when itemsPerPage changes
  useEffect(() => {
    setVisibleCount(itemsPerPage);
  }, [itemsPerPage]);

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
    limit: visibleCount,
    sort_by: sortBy,
    sort: sortDir,
    brand_id: selectedBrand || undefined,
  });

  const products = productsData?.data || [];
  const totalItems = productsData?.pagination?.total || 0;
  const hasMore = visibleCount < totalItems;

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + itemsPerPage);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 768) {
        setGridCols(2);
      } else if (window.innerWidth < 1024) {
        setGridCols(3);
      }
    }
  }, []);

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
            currentPage={1}
            itemsPerPage={products.length}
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
            {isLoading && products.length === 0 ? (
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
              !isLoading && (
                <EmptyState
                  title="No products found"
                  description="We couldn't find any new arrivals at the moment. Try adjusting your filters
                  or checking back later."
                  icon={ShoppingBag}
                  className="col-span-full"
                />
              )
            )}
          </div>

          {products.length > 0 && hasMore && (
            <div className="flex justify-center flex-col items-center gap-4 mt-12 ">
              <p className="text-sm font-medium text-primary-400  text-center">
                Showing {products.length} of {totalItems} products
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
