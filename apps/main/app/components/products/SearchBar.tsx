'use client';
import useSearch from '@/app/hooks/useSearch';
import { ArrowLeft, Clock, Loader2, Package, Search, TrendingUp, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useRouter } from 'next/navigation';

import { productApi } from '@/app/api/product.api';
import { formatPrice } from '@/lib/utils';
import { type Product } from '@repo/shared';

const POPULAR_SUGGESTIONS = [
  'CND Shellac',
  'Gel Polish',
  'Base Coat',
  'Top Coat',
  'Nail Art',
  'Diva Gel',
  'Cat Eye Polish',
];

interface SearchBarProps {
  className?: string;
  onClose?: () => void;
}

export default function SearchBar({ className = '', onClose }: SearchBarProps) {
  const { query, setQuery, debouncedQuery, clearSearch, isTyping } = useSearch();
  const [results, setResults] = useState<Product[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isMobileSearch, setIsMobileSearch] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [popularSuggestions, setPopularSuggestions] = useState<string[]>([]);

  const isSearching = isLoading || (isTyping && query.trim().length >= 1);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    const savedHistory = localStorage.getItem('search_history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }

    // Fetch popular suggestions
    productApi
      .getPopularSuggestions()
      .then(setPopularSuggestions)
      .catch(() => setPopularSuggestions([]));
  }, []);

  // Search logic — real API call
  useEffect(() => {
    if (debouncedQuery.trim().length > 1) {
      setIsLoading(true);
      productApi
        .getProducts({ q: debouncedQuery.trim(), limit: 8 })
        .then((res) => {
          setResults(res.data ?? []);
        })
        .catch(() => setResults([]))
        .finally(() => setIsLoading(false));
    } else {
      setResults([]);
    }
  }, [debouncedQuery]);

  // Click outside handler (Desktop only)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (!isMobileSearch) {
          setIsOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMobileSearch]);

  const saveToHistory = (term: string) => {
    const trimmedTerm = term.trim();
    if (!trimmedTerm) return;
    const newHistory = [trimmedTerm, ...history.filter((h) => h !== trimmedTerm)];
    setHistory(newHistory);
    localStorage.setItem('search_history', JSON.stringify(newHistory));
  };

  const clearAllHistory = () => {
    setHistory([]);
    localStorage.removeItem('search_history');
  };

  const removeFromHistory = (term: string) => {
    const newHistory = history.filter((h) => h !== term);
    setHistory(newHistory);
    localStorage.setItem('search_history', JSON.stringify(newHistory));
  };

  const handleTagClick = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    saveToHistory(trimmed);
    closeMobileSearch();
    if (onClose) onClose();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      saveToHistory(query);
      closeMobileSearch();
      if (onClose) onClose();
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleFocus = () => {
    if (window.innerWidth < 768) {
      setIsMobileSearch(true);
      document.body.style.overflow = 'hidden';
    } else {
      setIsOpen(true);
    }
  };

  const closeMobileSearch = () => {
    setIsMobileSearch(false);
    setIsOpen(false);
    document.body.style.overflow = 'unset';
  };

  const searchContent = (
    <div
      className={`${isMobileSearch ? 'fixed inset-0 z-10002 bg-white flex flex-col animate-in slide-in-from-bottom duration-300' : 'relative w-full'}`}
    >
      {/* Search Header (Input Area) */}
      <div className={`${isMobileSearch ? 'p-3 border-b border-gray-50' : ''}`}>
        <form
          onSubmit={handleSubmit}
          className={`flex items-center bg-white border rounded-full transition-all focus-within:border-primary-100 focus-within:ring-4 focus-within:ring-primary-100 group relative overflow-hidden ${className} ${isMobileSearch ? 'bg-gray-50 border-transparent focus-within:bg-white h-11' : ''}`}
        >
          {isMobileSearch ? (
            <button
              type="button"
              onClick={closeMobileSearch}
              className="pl-4 pr-2 text-gray-400 hover:text-gray-600 transition-colors shrink-0"
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <div className="pl-4 pr-1 text-gray-400 shrink-0">
              {isSearching ? (
                <Loader2 size={18} className="animate-spin text-primary-500" />
              ) : (
                <Search size={18} />
              )}
            </div>
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            autoFocus={isMobileSearch}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={handleFocus}
            placeholder={
              typeof window !== 'undefined' && window.innerWidth <= 375
                ? 'Search for products...'
                : 'Search for products, brands...'
            }
            className={`flex-1 min-w-0 py-2.5 bg-transparent outline-none text-gray-900 text-base md:text-sm font-medium placeholder:text-gray-400 ${!isMobileSearch && 'px-2'}`}
          />

          <div className="flex items-center shrink-0 pr-2">
            {query && (
              <button
                type="button"
                onClick={() => {
                  clearSearch();
                  setResults([]);
                  inputRef.current?.focus();
                }}
                className="p-1.5 text-primary-400 hover:bg-primary-400/5 rounded-full transition-colors mr-1"
              >
                <X size={16} />
              </button>
            )}

            {isMobileSearch && (
              <button
                type="submit"
                disabled={isSearching}
                className="p-1.5 text-white bg-primary-400 rounded-full hover:bg-primary-400/20 transition-colors mr-1 disabled:opacity-50"
              >
                {isSearching ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Search size={16} />
                )}
              </button>
            )}
          </div>

          {/* Loading Progress Bar */}
          {isSearching && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 overflow-hidden rounded-b-full">
              <div className="h-full bg-primary-500 animate-loading-bar" />
            </div>
          )}
        </form>
      </div>

      {/* Results / Suggestions Area (Mobile) */}
      {isMobileSearch && (
        <div className="flex-1 bg-white overflow-y-auto p-4 scrollbar-hide">
          {/* 1. Recent Searches */}
          {query.trim().length <= 1 && history.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <Clock size={16} className="text-gray-400" />
                  Recent Searches
                </span>
                <button
                  type="button"
                  onClick={clearAllHistory}
                  className="text-sm text-primary-400 hover:opacity-80 transition-opacity font-semibold"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {history.map((term, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-1 bg-gray-50 hover:bg-gray-100 border border-gray-100 rounded-full pl-3 pr-1 py-1.5 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => handleTagClick(term)}
                      className="text-sm text-gray-700"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromHistory(term)}
                      className="p-1 text-primary-400 hover:bg-primary-400/10 rounded-full"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. Popular Suggestions */}
          {(query.trim().length <= 1 || results.length > 0) && (
            <div className="mb-6">
              <div className="mb-3">
                <span className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <TrendingUp size={16} className="text-gray-900" />
                  Popular Right Now
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(popularSuggestions.length > 0 ? popularSuggestions : POPULAR_SUGGESTIONS).map(
                  (suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => handleTagClick(suggestion)}
                      className="px-4 py-2 bg-white border border-gray-200 hover:border-primary-200 hover:bg-primary-50 rounded-full text-sm hover:text-primary-400 transition-all font-medium text-gray-700"
                    >
                      {suggestion}
                    </button>
                  ),
                )}
              </div>
            </div>
          )}

          {/* 3. Products Results */}
          {(debouncedQuery.trim().length >= 1 || isSearching) && (
            <div className="pb-20 min-h-75">
              {isSearching ? (
                <div className="space-y-4 py-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-center gap-4 animate-pulse">
                      <div className="w-16 h-16 bg-gray-100 rounded-xl shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-100 rounded-md w-3/4" />
                        <div className="h-3 bg-gray-100 rounded-md w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : results.length > 0 ? (
                <>
                  <div className="mb-3 text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <Package size={16} className="text-gray-400" />
                    Products ({results.length})
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {results.map((product) => (
                      <Link
                        key={product.id}
                        href={`/product/${product.slug}`}
                        onClick={() => {
                          closeMobileSearch();
                          if (onClose) onClose();
                        }}
                        className="flex flex-col group bg-white p-3 rounded-2xl border border-gray-100 shadow-sm hover:border-primary-200 hover:shadow-md transition-all"
                      >
                        <div className="w-full aspect-square rounded-xl overflow-hidden bg-gray-50 shrink-0 relative mb-3">
                          <Image
                            src={product.images?.[0] ?? '/placeholder.png'}
                            alt={product.name}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <div className="flex-1 flex flex-col">
                          <span className="text-[10px] font-semibold text-primary-500 bg-primary-50 px-2 py-0.5 rounded-md w-fit mb-1.5">
                            {product.category_name}
                          </span>
                          <h4 className="text-sm font-medium text-gray-900 line-clamp-2 mb-2 group-hover:text-primary-500 transition-colors">
                            {product.name}
                          </h4>
                          <div className="mt-auto font-bold text-gray-900 text-base">
                            £{formatPrice(product.sale_price ?? product.base_price)}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                  {results.length > 0 && (
                    <Link
                      href={`/search?q=${encodeURIComponent(debouncedQuery)}`}
                      onClick={() => {
                        closeMobileSearch();
                        if (onClose) onClose();
                      }}
                      className="flex items-center justify-center w-full mt-4 py-3 text-sm font-semibold text-gray-900 bg-primary-50 hover:bg-primary-100 rounded-xl transition-colors"
                    >
                      View all results for &quot;{debouncedQuery}&quot;
                    </Link>
                  )}
                </>
              ) : (
                <div className="py-16 text-center">
                  <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search size={28} className="text-gray-300" />
                  </div>
                  <p className="text-base font-medium text-gray-900">No results found</p>
                  <p className="text-sm text-gray-500 mt-1 mb-6">
                    We couldn&apos;t find anything for &quot;{debouncedQuery}&quot;
                  </p>
                  <div className="inline-flex flex-wrap justify-center gap-2">
                    <span className="text-sm text-gray-400 w-full mb-2">Try searching for:</span>
                    {(popularSuggestions.length > 0 ? popularSuggestions : POPULAR_SUGGESTIONS).map(
                      (s) => (
                        <button
                          key={s}
                          onClick={() => handleTagClick(s)}
                          className="text-xs px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition-colors"
                        >
                          {s}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (!mounted) return null;

  if (isMobileSearch) {
    return createPortal(searchContent, document.body);
  }

  return (
    <div className="relative w-full" ref={containerRef}>
      <form
        onSubmit={handleSubmit}
        className={`flex items-center bg-white border border-gray-100 rounded-full transition-all hover:border-primary-50 focus-within:border-primary-50 focus-within:ring-2 focus-within:ring-primary-50 group relative shadow-sm w-full overflow-hidden ${className}`}
      >
        <div className="pl-4 pr-1 text-gray-400 shrink-0 group-focus-within:text-gray-900 transition-colors">
          {isSearching ? (
            <Loader2 size={18} className="animate-spin text-primary-500" />
          ) : (
            <Search size={18} />
          )}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={handleFocus}
          placeholder={
            typeof window !== 'undefined' && window.innerWidth <= 320 && window.innerWidth <= 374
              ? 'Search for products...'
              : 'Search for products, brands...'
          }
          className="flex-1 min-w-0 py-2.5 px-2 bg-transparent outline-none text-gray-900 text-base md:text-sm font-medium placeholder:text-gray-400"
        />
        <div className="flex items-center shrink-0 pr-2">
          {query && (
            <button
              type="button"
              onClick={() => {
                clearSearch();
                setResults([]);
                inputRef.current?.focus();
              }}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors mr-1"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Loading Progress Bar */}
        {isSearching && (
          <div className="absolute bottom-0 left-0 right-0 h-0.5 overflow-hidden rounded-b-full">
            <div className="h-full bg-primary-500 animate-loading-bar" />
          </div>
        )}
      </form>

      {/* Desktop Dropdown */}
      {isOpen && !isMobileSearch && (
        <div className="hidden md:block absolute top-[calc(100%+8px)] left-0 right-0 bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-gray-100 z-50 overflow-hidden transform origin-top animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="max-h-120 overflow-y-auto p-2 scrollbar-hide">
            {/* Desktop Empty State - Recent & Popular */}
            {query.trim().length <= 1 && (
              <div className="p-3">
                {history.length > 0 && (
                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-gray-500 flex items-center gap-1.5">
                        <Clock size={14} />
                        Recent Searches
                      </span>
                      <button
                        type="button"
                        onClick={clearAllHistory}
                        className="text-xs font-semibold text-primary-400 hover:opacity-80 transition-opacity uppercase tracking-wider cursor-pointer"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {history.map((h) => (
                        <div
                          key={h}
                          className="group/item flex items-center gap-1 bg-gray-50 border border-gray-100/50 hover:border-gray-200 px-3 py-1.5 rounded-full transition-all"
                        >
                          <button
                            onClick={() => handleTagClick(h)}
                            className="text-sm text-gray-700 hover:text-gray-900 font-medium"
                          >
                            {h}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFromHistory(h);
                            }}
                            className="text-primary-400 hover:bg-primary-400/10 rounded-full p-0.5 transition-colors ml-1"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-xs font-semibold text-gray-500 flex items-center gap-1.5 mb-3">
                    <TrendingUp size={14} />
                    Popular Right Now
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(popularSuggestions.length > 0 ? popularSuggestions : POPULAR_SUGGESTIONS).map(
                      (h) => (
                        <button
                          key={h}
                          onClick={() => handleTagClick(h)}
                          className="text-sm bg-white border border-gray-100 hover:border-primary-200 hover:bg-primary-50 px-3 py-1.5 rounded-full text-gray-600 hover:text-primary-500 cursor-pointer transition-all"
                        >
                          {h}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Desktop Results */}
            {(debouncedQuery.trim().length > 1 || isSearching) && (
              <div className="p-1 min-h-50">
                {isSearching ? (
                  <div className="space-y-2 p-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="flex items-center gap-3 p-2 animate-pulse">
                        <div className="w-12 h-12 bg-gray-100 rounded-lg shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3.5 bg-gray-100 rounded-md w-2/3" />
                          <div className="h-3 bg-gray-100 rounded-md w-1/4" />
                        </div>
                        <div className="w-12 h-4 bg-gray-100 rounded-md" />
                      </div>
                    ))}
                  </div>
                ) : results.length > 0 ? (
                  <>
                    <div className="px-3 py-2 text-xs font-semibold text-gray-500 flex items-center gap-1.5 mb-1">
                      <Package size={14} />
                      Products
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {results.map((p) => (
                        <Link
                          key={p.id}
                          href={`/product/${p.slug}`}
                          onClick={() => {
                            setIsOpen(false);
                            if (onClose) onClose();
                          }}
                          className="flex items-start gap-3 p-3 bg-white border border-gray-100 hover:border-primary-200 hover:shadow-md rounded-2xl transition-all group"
                        >
                          <div className="w-20 h-20 relative bg-gray-50 rounded-xl overflow-hidden shrink-0 border border-gray-100/50">
                            <Image
                              src={p.images?.[0] ?? '/placeholder.png'}
                              alt={p.name}
                              fill
                              className="object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          </div>
                          <div className="flex-1 min-w-0 flex flex-col h-full">
                            <div className="text-xs font-medium text-primary-500 bg-primary-50 w-fit px-2 py-0.5 rounded-md mb-1.5">
                              {p.category_name}
                            </div>
                            <div className="text-sm font-medium text-gray-900 line-clamp-2 group-hover:text-primary-500 transition-colors leading-snug mb-2">
                              {p.name}
                            </div>
                            <div className="mt-auto font-bold text-gray-900 text-base">
                              £{formatPrice(p.sale_price ?? p.base_price)}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>

                    {results.length > 0 && (
                      <Link
                        href={`/search?q=${encodeURIComponent(debouncedQuery)}`}
                        onClick={() => {
                          setIsOpen(false);
                          if (onClose) onClose();
                        }}
                        className="block w-full text-center mt-3 py-2.5 text-sm font-medium text-gray-900 bg-primary-50 hover:bg-primary-100 rounded-xl transition-colors"
                      >
                        View all results for &quot;{debouncedQuery}&quot;
                      </Link>
                    )}
                  </>
                ) : (
                  <div className="py-12 px-4 text-center">
                    <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Search size={20} className="text-gray-400" />
                    </div>
                    <p className="text-sm font-medium text-gray-900 mb-1">No results found</p>
                    <p className="text-xs text-gray-500">
                      Try checking for typos or using different keywords.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
