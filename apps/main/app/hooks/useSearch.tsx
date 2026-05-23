'use client';

import { useState, useEffect } from 'react';

import { limitSearchQueryInput, normalizeSearchQuery } from '@/lib/constants/search';

export default function useSearch(initialValue: string = '', delay: number = 500) {
  const [query, setQueryState] = useState(normalizeSearchQuery(initialValue));
  const [debouncedQuery, setDebouncedQuery] = useState(normalizeSearchQuery(initialValue));

  const setQuery = (value: string) => {
    setQueryState(limitSearchQueryInput(value));
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, delay);

    // Clear timeout nếu người dùng tiếp tục gõ trước khi hết delay
    return () => clearTimeout(handler);
  }, [query, delay]);

  const clearSearch = () => setQueryState('');

  return {
    query,
    setQuery,
    debouncedQuery,
    clearSearch,
    isTyping: query !== debouncedQuery,
  };
}
