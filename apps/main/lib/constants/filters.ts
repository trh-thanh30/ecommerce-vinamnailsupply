export interface FilterOption {
  label: string;
  value: string;
  colorHex?: string;
}

export interface AdvancedFiltersState {
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  isFeatured: boolean;
  brandId: string | null;
  categoryId: string | null;
}

export interface PriceRange {
  min: number;
  max: number;
}

export const DEFAULT_PRICE_RANGE: PriceRange = {
  min: 0,
  max: 2500,
};

export const EMPTY_ADVANCED_FILTERS: AdvancedFiltersState = {
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  isFeatured: false,
  brandId: null,
  categoryId: null,
};

export const hasAdvancedFilters = (filters: AdvancedFiltersState) =>
  filters.minPrice !== null ||
  filters.maxPrice !== null ||
  filters.inStockOnly ||
  filters.isFeatured ||
  Boolean(filters.brandId) ||
  Boolean(filters.categoryId);
