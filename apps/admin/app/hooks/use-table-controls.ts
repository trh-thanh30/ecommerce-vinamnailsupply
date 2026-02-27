import { useCallback, useState } from 'react';

export interface SortConfig {
  field: string;
  order: 'asc' | 'desc';
}

export interface FilterConfig {
  [key: string]: unknown;
}

export interface PaginationConfig {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export function useTableControls() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(10);
  const [searchQuery, setSearchQueryState] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [filters, setFilters] = useState<FilterConfig>({});
  const [dateRange, setDateRangeState] = useState<{ from?: string; to?: string } | undefined>();
  const [isLoading, setIsLoading] = useState(false);

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setCurrentPage(1);
  }, []);

  const setSearchQuery = useCallback((query: string) => {
    setSearchQueryState(query);
    setCurrentPage(1);
  }, []);

  const handleSort = useCallback((field: string) => {
    setSortConfig((current) => {
      if (current?.field === field) {
        return {
          field,
          order: current.order === 'asc' ? 'desc' : 'asc',
        };
      }
      return { field, order: 'desc' };
    });
  }, []);

  const addFilter = useCallback((key: string, value: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }, []);

  const removeFilter = useCallback((key: string) => {
    setFilters((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setCurrentPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({});
    setCurrentPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQueryState('');
    setCurrentPage(1);
  }, []);

  const setDateRange = useCallback((range: { from?: string; to?: string } | undefined) => {
    setDateRangeState(range);
    setCurrentPage(1);
  }, []);

  const resetAll = useCallback(() => {
    setCurrentPage(1);
    setPageSizeState(10);
    setSearchQueryState('');
    setSortConfig(null);
    setFilters({});
    setDateRangeState(undefined);
  }, []);

  return {
    // Pagination
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,

    // Sorting
    sortField: sortConfig?.field ?? null,
    sortOrder: sortConfig?.order ?? null,
    handleSort,

    // Filter
    filters,
    setFilters,
    addFilter,
    removeFilter,
    resetFilters,

    // Search
    searchQuery,
    setSearchQuery,
    clearSearch,

    // Date Range
    dateRange,
    setDateRange,

    // Helper
    isLoading,
    setIsLoading,
    resetAll,
  };
}
