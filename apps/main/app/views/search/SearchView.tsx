'use client';

import React, { useState, useMemo, Suspense } from 'react';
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

interface Product {
  id: string;
  productName: string;
  category: string;
  img: string;
  originPrice: number;
  priceNow: number;
  link: string;
}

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

const BASE_PRODUCTS: Omit<Product, 'id' | 'link'>[] = [
  {
    productName: 'CND Shellac – Base Coat 12.5ml & Top Coat 15ml COMBO',
    category: 'CND Shellac Essentials',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-300x360.jpg',
    originPrice: 15.5,
    priceNow: 12.95,
  },
  {
    productName: 'Gelish – Top and Base Coat Combo',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
    originPrice: 30.0,
    priceNow: 19.99,
  },
  {
    productName: 'DND DC Gel Base Coat – 500ml',
    category: 'GEL POLISH BASE COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DND-DC-Gel-Base-Coat-–-500ml--300x360.jpg',
    originPrice: 24.0,
    priceNow: 18.0,
  },
  {
    productName: 'DND DC Gel Top Coat No Cleanser – 500ml',
    category: 'GEL POLISH TOP COATS',
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DC-900-500ml-300x360.png',
    originPrice: 12.0,
    priceNow: 10.5,
  },
];

const ALL_PRODUCTS: Product[] = Array.from({ length: 120 }, (_, i) => {
  const baseProduct = BASE_PRODUCTS[i % BASE_PRODUCTS.length];
  const fullProductName = `${baseProduct!.productName} #${i + 1}`;
  const productSlug = fullProductName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return {
    ...baseProduct!,
    id: `${i + 1}`,
    productName: fullProductName,
    link: `/product/${productSlug}`,
    description: 'Sample description for search results.',
  };
});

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

  // Mock search logic
  const filteredProducts = useMemo(() => {
    let filtered = ALL_PRODUCTS;
    if (query) {
      filtered = filtered.filter(
        (p) =>
          p.productName.toLowerCase().includes(query.toLowerCase()) ||
          p.category.toLowerCase().includes(query.toLowerCase()),
      );
    }
    // Simulate real search by shuffling or limiting results if needed.
    // Here we just return the filtered list to allow pagination to handle the rest.
    return filtered;
  }, [query]);

  const currentProducts = useMemo(() => {
    return filteredProducts.slice(0, visibleCount);
  }, [visibleCount, filteredProducts]);

  const hasMore = visibleCount < filteredProducts.length;

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + itemsPerPage);
  };

  return (
    <div className="relative min-h-screen pb-16 bg-[#fcfaf8]">
      {/* Subtle Page Texture */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.02]">
        <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/clean-textile.png')]"></div>
      </div>

      <div className="relative z-10 pt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="mb-10 text-center md:text-left flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold text-emerald/40 uppercase tracking-widest mb-2 flex items-center justify-center md:justify-start gap-1.5">
                <Search size={14} className="text-emerald/60" />
                Search Results
              </p>
              <h1 className="text-3xl md:text-5xl font-black text-emerald tracking-tight">
                {query ? (
                  <span>
                    Results for <span className="text-primary-pink">&quot;{query}&quot;</span>
                  </span>
                ) : (
                  'All Products'
                )}
              </h1>
            </div>
            <p className="text-emerald/60 text-sm font-medium bg-emerald/5 px-4 py-2 rounded-full w-fit mx-auto md:mx-0">
              Found <span className="font-bold text-emerald">{filteredProducts.length}</span> items
            </p>
          </div>

          {/* Quick Search on Mobile */}
          <div className="md:hidden pb-6">
            <SearchBar className="bg-white shadow-sm ring-1 ring-[#eaddcf]/80" />
          </div>

          <div className="bg-white border border-[#eaddcf]/60 rounded-2xl shadow-sm mb-8">
            {/* Top Row: Showing & Display Controls */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5 md:px-8 md:py-5">
              <div className="text-sm font-medium text-zinc-500">
                Showing{' '}
                <span className="text-primary-pink font-bold">{currentProducts.length}</span> of{' '}
                <span className="font-bold">{filteredProducts.length}</span> results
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
              {currentProducts.map((product) => (
                <ProductCardItem
                  key={product.id}
                  product={product}
                  variant={gridCols === 1 ? 'list' : 'default'}
                  className={gridCols === 1 ? 'max-w-full' : 'w-full'}
                />
              ))}
            </div>
          ) : (
            <div className="py-24 text-center bg-white border border-[#eaddcf]/60 rounded-2xl shadow-sm">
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
                className="px-8 py-3 bg-emerald text-white font-bold rounded-full hover:bg-emerald/90 transition-colors shadow-sm hover:shadow-md uppercase tracking-widest text-xs"
              >
                Continue Shopping
              </button>
            </div>
          )}

          {filteredProducts.length > 0 && hasMore && (
            <div className="mt-16 flex flex-col items-center gap-4 pt-12 border-t border-[#eaddcf]/60">
              <p className="text-sm font-medium text-zinc-500 mb-2">
                Showing {currentProducts.length} of {filteredProducts.length} products
              </p>
              <button
                onClick={handleLoadMore}
                className="px-8 py-3.5 bg-white border border-emerald text-emerald font-bold rounded-full hover:bg-emerald hover:text-white transition-all shadow-sm hover:shadow-md active:scale-95 uppercase tracking-widest text-xs"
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
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald"></div>
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}
