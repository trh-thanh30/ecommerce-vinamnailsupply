'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { SlidersHorizontal, Search } from 'lucide-react';
import { cn, getGridClasses } from '@/lib/utils';
import SortSelect from '@/app/components/ui/SortSelect';
import QuickFilterDropdown from '@/app/components/ui/QuickFilterDropdown';
import MoreFiltersSidebar, { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';
import ViewAsSelector from '@/app/components/ui/ViewAsSelector';
import ItemsPerPageSelector from '@/app/components/ui/ItemsPerPageSelector';
import { ProductCardItem } from '@/app/components/products/ProductCard';
import SearchBar from '@/app/components/products/SearchBar';
import { useProducts } from '@/app/hooks/useProduct';

const BRAND_OPTIONS = [
  { label: 'OPI', value: 'opi' },
  { label: 'CND', value: 'cnd' },
  { label: 'Essie', value: 'essie' },
  { label: 'Gelish', value: 'gelish' },
  { label: 'DND', value: 'dnd' },
];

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

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';

  const [visibleCount, setVisibleCount] = useState(10);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<string | null>(null);

  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({
    finishes: [],
    sizes: [],
    inStockOnly: false,
  });

  const [itemsPerPage, setItemsPerPage] = useState(10); // 20 items per page for search
  const [gridCols, setGridCols] = useState(4); // Default to 4 columns on desktop

  // Reset visibleCount when query or itemsPerPage changes
  React.useEffect(() => {
    setVisibleCount(itemsPerPage);
  }, [query, itemsPerPage]);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth < 768) {
        setGridCols(2);
      } else if (window.innerWidth < 1024) {
        setGridCols(3);
      }
    }
  }, []);

  // Logic to fetch products from API based on query
  const { data: productsData, isLoading } = useProducts({
    limit: visibleCount,
    q: query,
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
      {/* Subtle Page Texture */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.02]">
        <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/clean-textile.png')]"></div>
      </div>

      <div className="relative z-10 pt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="mb-10 text-center md:text-left flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold text-gray-900/40 uppercase tracking-widest mb-2 flex items-center justify-center md:justify-start gap-1.5">
                <Search size={14} className="text-gray-900/60" />
                Search Results
              </p>
              <h1 className="text-3xl md:text-5xl font-black text-gray-900 tracking-tight">
                {query ? (
                  <span>
                    Results for <span className="text-color-primary-400">&quot;{query}&quot;</span>
                  </span>
                ) : (
                  'All Products'
                )}
              </h1>
            </div>
            <p className="text-gray-900/60 text-sm font-medium bg-color-primary-500/5 px-4 py-2 rounded-full w-fit mx-auto md:mx-0">
              Found <span className="font-bold text-gray-900">{totalItems}</span> items
            </p>
          </div>

          {/* Quick Search on Mobile */}
          <div className="md:hidden pb-6">
            <SearchBar className="bg-white shadow-sm ring-1 ring-[#eaddcf]/80" />
          </div>

          <div className="bg-white border border-gray-400/60 rounded-2xl shadow-sm mb-8">
            {/* Top Row: Showing & Display Controls */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5 md:px-8 md:py-5">
              <div className="text-sm font-medium text-zinc-500">
                Showing{' '}
                <span className="text-color-primary-400 font-bold">{currentProducts.length}</span>{' '}
                of <span className="font-bold">{totalItems}</span> results
              </div>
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
                options={BRAND_OPTIONS}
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

          {filteredProducts.length > 0 ? (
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
          ) : !isLoading ? (
            <div className="py-24 text-center bg-white border border-gray-400/60 rounded-2xl shadow-sm">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Search size={40} className="text-gray-300" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No results found</h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">
                We couldn&apos;t find any products matching &quot;{query}&quot;. Try checking your
                spelling or using different keywords.
              </p>
              <button
                onClick={() => {
                  window.location.href = '/';
                }}
                className="px-8 py-3 bg-color-primary-500 text-white font-bold rounded-full hover:bg-color-primary-500/90 transition-colors shadow-sm hover:shadow-md uppercase tracking-widest text-xs"
              >
                Continue Shopping
              </button>
            </div>
          ) : null}

          {filteredProducts.length > 0 && hasMore && (
            <div className="mt-16 flex flex-col items-center gap-4 pt-12 border-t border-gray-400/60">
              <p className="text-sm font-medium text-zinc-500 mb-2">
                Showing {currentProducts.length} of {totalItems} products
              </p>
              <button
                onClick={handleLoadMore}
                className="px-8 py-3.5 bg-white border border-color-primary-500 text-gray-900 font-bold rounded-full hover:bg-color-primary-500 hover:text-white transition-all shadow-sm hover:shadow-md active:scale-95 uppercase tracking-widest text-xs"
              >
                Load More Products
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
        <div className="min-h-[50vh] flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-color-primary-500"></div>
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}
