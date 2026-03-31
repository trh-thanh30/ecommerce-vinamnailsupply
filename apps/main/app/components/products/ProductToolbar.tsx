'use client';

import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import ShowingResults from '@/app/components/ui/ShowingResults';
import ViewAsSelector from '@/app/components/ui/ViewAsSelector';
import ItemsPerPageSelector from '@/app/components/ui/ItemsPerPageSelector';
import SortSelect from '@/app/components/ui/SortSelect';
import QuickFilterDropdown from '@/app/components/ui/QuickFilterDropdown';
import { AdvancedFilters } from '@/app/components/ui/MoreFiltersSidebar';

interface FilterOption {
  label: string;
  value: string;
  colorHex?: string;
}

interface ProductToolbarProps {
  // Pagination & Results
  currentPage: number;
  itemsPerPage: number;
  totalItems: number;
  setItemsPerPage: (value: number) => void;

  // View Controls
  gridCols: number;
  setGridCols: (value: number) => void;

  // Sorting
  sortValue?: string;
  onSortSelect?: (value: string) => void;
  showSortOnMobile?: boolean;

  // Quick Filters
  brandOptions: FilterOption[];
  selectedBrand: string | null;
  setSelectedBrand: (value: string | null) => void;

  colorOptions: FilterOption[];
  selectedColor: string | null;
  setSelectedColor: (value: string | null) => void;

  priceOptions: FilterOption[];
  selectedPrice: string | null;
  setSelectedPrice: (value: string | null) => void;

  // Advanced Filters
  advancedFilters: AdvancedFilters;
  setAdvancedFilters: (filters: AdvancedFilters) => void;
  onOpenAdvancedFilters: () => void;
}

const ProductToolbar: React.FC<ProductToolbarProps> = ({
  currentPage,
  itemsPerPage,
  totalItems,
  setItemsPerPage,
  gridCols,
  setGridCols,
  sortValue = 'menu_order',
  onSortSelect = (v) => console.log('Sort changed to:', v),
  showSortOnMobile = true,
  brandOptions,
  selectedBrand,
  setSelectedBrand,
  colorOptions,
  selectedColor,
  setSelectedColor,
  priceOptions,
  selectedPrice,
  setSelectedPrice,
  advancedFilters,
  setAdvancedFilters,
  onOpenAdvancedFilters,
}) => {
  const hasActiveFilters =
    selectedBrand ||
    selectedColor ||
    selectedPrice ||
    advancedFilters.finishes.length > 0 ||
    advancedFilters.sizes.length > 0 ||
    advancedFilters.inStockOnly;

  const countAdvancedFilters =
    (advancedFilters.finishes.length > 0 ? 1 : 0) +
    (advancedFilters.sizes.length > 0 ? 1 : 0) +
    (advancedFilters.inStockOnly ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedBrand(null);
    setSelectedColor(null);
    setSelectedPrice(null);
    setAdvancedFilters({ finishes: [], sizes: [], inStockOnly: false });
  };

  return (
    <div className="bg-white rounded-md border border-gray-100 shadow-xs mb-8">
      {/* Top Row: Showing & Display Controls */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 md:px-8 md:py-6">
        <ShowingResults
          currentPage={currentPage}
          itemsPerPage={itemsPerPage}
          totalItems={totalItems}
          className="w-full md:w-auto justify-center md:justify-start"
          textClassName="text-primary-400"
        />
        <div className="w-full md:w-auto">
          {/* Desktop Controls */}
          <div className="hidden md:flex items-center justify-end gap-3 lg:gap-4 pb-2 md:pb-0">
            <ViewAsSelector current={gridCols} onChange={setGridCols} />
            <div className="h-6 w-px bg-zinc-200 mx-1" />
            <ItemsPerPageSelector value={itemsPerPage} onChange={setItemsPerPage} />
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden flex-row items-center justify-between w-full pb-2 gap-1 sm:gap-2">
            <button
              onClick={onOpenAdvancedFilters}
              className="flex items-center gap-1.5 text-sm font-semibold  tracking-widest text-primary-400 bg-white px-3 py-1.5 rounded-full border border-primary-400 shadow-sm shrink-0"
            >
              <SlidersHorizontal size={14} />
              <span className="hidden sm:inline">Filter</span>
            </button>

            <ViewAsSelector current={gridCols} onChange={setGridCols} />

            {showSortOnMobile && <SortSelect value={sortValue} onSelect={onSortSelect} />}
          </div>
        </div>
      </div>

      {/* Separator Line Inside the Box */}
      <div className="h-px bg-[#eaddcf]/40 mx-5 md:mx-8 hidden md:block" />

      {/* Bottom Row: Quick Filters */}
      <div className="hidden md:flex flex-wrap items-center gap-2 p-4 md:px-8 md:py-5">
        <QuickFilterDropdown
          label="Brand"
          options={brandOptions}
          selectedValue={selectedBrand}
          onSelect={setSelectedBrand}
        />
        <QuickFilterDropdown
          label="Color"
          options={colorOptions}
          selectedValue={selectedColor}
          onSelect={setSelectedColor}
          isColorMode
        />
        <QuickFilterDropdown
          label="Price"
          options={priceOptions}
          selectedValue={selectedPrice}
          onSelect={setSelectedPrice}
        />

        <button
          onClick={onOpenAdvancedFilters}
          className={`hidden md:inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-sm
            ${
              countAdvancedFilters > 0
                ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300'
            }
          `}
        >
          <SlidersHorizontal
            size={14}
            className={countAdvancedFilters > 0 ? 'text-zinc-300' : 'text-zinc-500'}
          />
          Filters
          {countAdvancedFilters > 0 && (
            <span className="ml-1 bg-white text-zinc-900 w-4 h-4 flex items-center justify-center rounded-full text-[10px] font-bold">
              {countAdvancedFilters}
            </span>
          )}
        </button>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <div className="h-6 w-px bg-[#eaddcf]/60 mx-1 hidden lg:block" />
          <SortSelect value={sortValue} onSelect={onSortSelect} />
        </div>

        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 ml-2 whitespace-nowrap transition-colors"
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
};

export default ProductToolbar;
