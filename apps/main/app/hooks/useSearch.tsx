'use client';

import { useState, useEffect } from 'react';

export default function useSearch(initialValue: string = '', delay: number = 500) {
  const [query, setQuery] = useState(initialValue);
  const [debouncedQuery, setDebouncedQuery] = useState(initialValue);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, delay);

    // Clear timeout nếu người dùng tiếp tục gõ trước khi hết delay
    return () => clearTimeout(handler);
  }, [query, delay]);

  const clearSearch = () => setQuery('');

  return {
    query,
    setQuery,
    debouncedQuery,
    clearSearch,
    isTyping: query !== debouncedQuery,
  };
}
