'use client';

import { X, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Slider } from '@repo/ui/slider';

import {
  EMPTY_ADVANCED_FILTERS,
  DEFAULT_PRICE_RANGE,
  type AdvancedFiltersState,
  type FilterOption,
  type PriceRange,
} from '@/lib/constants/filters';

export type AdvancedFilters = AdvancedFiltersState;

interface MoreFiltersSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  initialFilters: AdvancedFilters;
  onApply: (filters: AdvancedFilters) => void | Promise<void>;
  brandOptions?: FilterOption[];
  categoryOptions?: FilterOption[];
  isLoading?: boolean;
  closeOnApply?: boolean;
  applyOnClear?: boolean;
  priceRange?: PriceRange;
}

export default function MoreFiltersSidebar({
  isOpen,
  onClose,
  initialFilters,
  onApply,
  brandOptions = [],
  categoryOptions = [],
  isLoading = false,
  closeOnApply = true,
  applyOnClear = false,
  priceRange,
}: MoreFiltersSidebarProps) {
  const [localFilters, setLocalFilters] = useState<AdvancedFilters>(initialFilters);
  const [mounted, setMounted] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync local state when sidebar opens
  useEffect(() => {
    if (isOpen) {
      setLocalFilters(initialFilters);
    }
  }, [isOpen, initialFilters]);

  const resolvedPriceRange = useMemo(() => {
    const min = Number(priceRange?.min ?? DEFAULT_PRICE_RANGE.min);
    const max = Number(priceRange?.max ?? DEFAULT_PRICE_RANGE.max);

    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
      return DEFAULT_PRICE_RANGE;
    }

    return {
      min: Math.max(0, Math.floor(min)),
      max: Math.ceil(max),
    };
  }, [priceRange]);

  const clampPrice = (value: number) =>
    Math.min(resolvedPriceRange.max, Math.max(resolvedPriceRange.min, value));

  const currentMinPrice = clampPrice(localFilters.minPrice ?? resolvedPriceRange.min);
  const currentMaxPrice = clampPrice(localFilters.maxPrice ?? resolvedPriceRange.max);

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onApply(localFilters);
      if (closeOnApply) {
        onClose();
      }
    } finally {
      setIsApplying(false);
    }
  };

  const handleClear = async () => {
    setLocalFilters(EMPTY_ADVANCED_FILTERS);

    if (!applyOnClear) {
      return;
    }

    setIsApplying(true);
    try {
      await onApply(EMPTY_ADVANCED_FILTERS);
      if (closeOnApply) {
        onClose();
      }
    } finally {
      setIsApplying(false);
    }
  };

  const handlePriceInputChange = (field: 'minPrice' | 'maxPrice', value: string) => {
    const parsedValue = value === '' ? null : Number(value);

    if (parsedValue !== null && Number.isNaN(parsedValue)) {
      return;
    }

    setLocalFilters((prev) => {
      const nextValue = parsedValue === null ? null : clampPrice(Math.round(parsedValue));
      const nextFilters = {
        ...prev,
        [field]: nextValue,
      };
      const minPrice = nextFilters.minPrice ?? resolvedPriceRange.min;
      const maxPrice = nextFilters.maxPrice ?? resolvedPriceRange.max;

      if (field === 'minPrice' && minPrice > maxPrice) {
        nextFilters.maxPrice = minPrice;
      }

      if (field === 'maxPrice' && maxPrice < minPrice) {
        nextFilters.minPrice = maxPrice;
      }

      return nextFilters;
    });
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-101 bg-black/30 backdrop-blur-sm transition-opacity"
        onClick={isApplying || isLoading ? undefined : onClose}
      />

      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-110 w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-left duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
          <h2 className="text-lg font-black text-primary-400 uppercase tracking-wide">
            More Filters
          </h2>
          <button
            onClick={onClose}
            disabled={isApplying || isLoading}
            className="p-2 -mr-2 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50 rounded-full transition-colors"
            aria-label="Close filters"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Price Range Section (First) */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-primary-400 uppercase tracking-wider">
                Price Range
              </h3>
              <span className="text-xs font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                ${currentMinPrice} — ${currentMaxPrice}
              </span>
            </div>
            <div className="px-2 pt-2">
              <Slider
                value={[currentMinPrice, currentMaxPrice]}
                min={resolvedPriceRange.min}
                max={resolvedPriceRange.max}
                className="bg-primary-400"
                step={1}
                minStepsBetweenThumbs={1}
                onValueChange={(vals) => {
                  setLocalFilters((prev) => ({
                    ...prev,
                    minPrice: vals[0] ?? null,
                    maxPrice: vals[1] ?? null,
                  }));
                }}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Min
                </span>
                <div className="flex items-center rounded-lg border border-zinc-200 bg-white px-3 py-2 focus-within:border-primary-400 transition-colors">
                  <span className="text-sm font-semibold text-zinc-400">$</span>
                  <input
                    type="number"
                    min={resolvedPriceRange.min}
                    max={resolvedPriceRange.max}
                    step={1}
                    value={localFilters.minPrice ?? ''}
                    onChange={(e) => handlePriceInputChange('minPrice', e.target.value)}
                    placeholder="0"
                    className="w-full bg-transparent pl-1 text-sm font-semibold text-zinc-700 outline-none placeholder:text-zinc-300"
                  />
                </div>
              </label>
              <label className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Max
                </span>
                <div className="flex items-center rounded-lg border border-zinc-200 bg-white px-3 py-2 focus-within:border-primary-400 transition-colors">
                  <span className="text-sm font-semibold text-zinc-400">$</span>
                  <input
                    type="number"
                    min={resolvedPriceRange.min}
                    max={resolvedPriceRange.max}
                    step={1}
                    value={localFilters.maxPrice ?? ''}
                    onChange={(e) => handlePriceInputChange('maxPrice', e.target.value)}
                    placeholder={String(resolvedPriceRange.max)}
                    className="w-full bg-transparent pl-1 text-sm font-semibold text-zinc-700 outline-none placeholder:text-zinc-300"
                  />
                </div>
              </label>
            </div>
          </div>

          {/* Availability Section */}
          <div>
            <h3 className="text-sm font-semibold text-primary-400 mb-4 uppercase tracking-wider">
              Availability
            </h3>
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-sm text-zinc-700 group-hover:text-primary-400 transition-colors">
                In Stock Only
              </span>
              <div
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${localFilters.inStockOnly ? 'bg-primary-400' : 'bg-zinc-200'}`}
                onClick={(e) => {
                  e.preventDefault();
                  setLocalFilters((prev) => ({ ...prev, inStockOnly: !prev.inStockOnly }));
                }}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localFilters.inStockOnly ? 'translate-x-6' : 'translate-x-1'}`}
                />
              </div>
            </label>
          </div>

          {/* Featured Section */}
          <div>
            <h3 className="text-sm font-semibold text-primary-400 mb-4 uppercase tracking-wider">
              Special
            </h3>
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-sm text-zinc-700 group-hover:text-primary-400 transition-colors">
                Featured Items
              </span>
              <div
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${localFilters.isFeatured ? 'bg-primary-400' : 'bg-zinc-200'}`}
                onClick={(e) => {
                  e.preventDefault();
                  setLocalFilters((prev) => ({ ...prev, isFeatured: !prev.isFeatured }));
                }}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localFilters.isFeatured ? 'translate-x-6' : 'translate-x-1'}`}
                />
              </div>
            </label>
          </div>

          {/* Brands Section */}
          {brandOptions.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-primary-400 mb-4 uppercase tracking-wider">
                Brands
              </h3>
              <div className="space-y-3">
                {brandOptions.map((brand) => {
                  const isSelected = localFilters.brandId === brand.value;
                  return (
                    <div
                      key={brand.value}
                      className="flex items-center gap-3 cursor-pointer group"
                      onClick={() =>
                        setLocalFilters((prev) => ({
                          ...prev,
                          brandId: prev.brandId === brand.value ? null : brand.value,
                        }))
                      }
                    >
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors
                        ${isSelected ? 'bg-primary-400 border-primary-400 text-white' : 'border-zinc-300 bg-white group-hover:border-primary-400'}
                      `}
                      >
                        {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                      <span
                        className={`text-sm tracking-tight transition-colors ${isSelected ? 'text-primary-400 font-semibold' : 'text-zinc-600 group-hover:text-primary-400'}`}
                      >
                        {brand.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Categories Section */}
          {categoryOptions.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-primary-400 mb-4 uppercase tracking-wider">
                Categories
              </h3>
              <div className="space-y-3">
                {categoryOptions.map((cat) => {
                  const isSelected = localFilters.categoryId === cat.value;
                  return (
                    <div
                      key={cat.value}
                      className="flex items-center gap-3 cursor-pointer group"
                      onClick={() =>
                        setLocalFilters((prev) => ({
                          ...prev,
                          categoryId: prev.categoryId === cat.value ? null : cat.value,
                        }))
                      }
                    >
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors
                        ${isSelected ? 'bg-primary-400 border-primary-400 text-white' : 'border-zinc-300 bg-white group-hover:border-primary-400'}
                      `}
                      >
                        {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                      <span
                        className={`text-sm tracking-tight transition-colors ${isSelected ? 'text-primary-400 font-semibold' : 'text-zinc-600 group-hover:text-primary-400'}`}
                      >
                        {cat.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-zinc-100 bg-zinc-50 flex items-center justify-between gap-4">
          <button
            onClick={handleClear}
            disabled={isApplying || isLoading}
            className="px-4 py-2.5 text-sm font-semibold text-zinc-400 hover:text-primary-400 transition-colors cursor-pointer"
          >
            Clear all
          </button>
          <button
            onClick={handleApply}
            disabled={isApplying || isLoading}
            className="flex-1 bg-primary-400 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-primary-500 transition-all active:scale-95 shadow-lg shadow-zinc-900/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {(isApplying || isLoading) && <Loader2 size={16} className="animate-spin" />}
            {isApplying || isLoading ? 'Applying...' : 'Apply Filters'}
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}
