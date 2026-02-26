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
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [filters, setFilters] = useState<FilterConfig>({});
  const [isLoading, setIsLoading] = useState(false);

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
    setSearchQuery('');
    setCurrentPage(1);
  }, []);

  const resetAll = useCallback(() => {
    setCurrentPage(1);
    setPageSize(10);
    setSearchQuery('');
    setSortConfig(null);
    setFilters({});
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

    // Helper
    isLoading,
    setIsLoading,
    resetAll,
  };
}
