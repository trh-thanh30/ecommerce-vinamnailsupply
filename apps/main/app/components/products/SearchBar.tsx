'use client';
import FallbackImage from '@/app/components/ui/FallbackImage';
import useSearch from '@/app/hooks/useSearch';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Package,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RemoveScroll } from 'react-remove-scroll';

import { useRouter } from 'next/navigation';

import { productApi } from '@/app/api/product.api';
import { usePopularSuggestions } from '@/app/hooks/useProduct';
import { getProductCardPricing } from '@/app/utils/product-pricing';
import {
  FALLBACK_SEARCH_SUGGESTIONS,
  MAX_SEARCH_QUERY_LENGTH,
  normalizeSearchQuery,
} from '@/lib/constants/search';
import { formatPrice } from '@/lib/utils';
import { type Product } from '@repo/shared';

interface SearchBarProps {
  className?: string;
  onClose?: () => void;
  variant?: 'input' | 'icon';
}

const POPULAR_SUGGESTIONS_PAGE_SIZE = 15;

export default function SearchBar({ className = '', onClose, variant = 'input' }: SearchBarProps) {
  const { query, setQuery, debouncedQuery, clearSearch, isTyping } = useSearch();
  const pricingTier = useAuthStore((state) => state.user?.customer_tier ?? 'GUEST');
  const [results, setResults] = useState<Product[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isMobileSearch, setIsMobileSearch] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [visiblePopularSuggestionCount, setVisiblePopularSuggestionCount] = useState(
    POPULAR_SUGGESTIONS_PAGE_SIZE,
  );
  const { data: popularSuggestions = [] } = usePopularSuggestions();

  const allPopularSuggestions =
    popularSuggestions.length > 0 ? popularSuggestions : FALLBACK_SEARCH_SUGGESTIONS;
  const visiblePopularSuggestions = allPopularSuggestions.slice(0, visiblePopularSuggestionCount);
  const canTogglePopularSuggestions = allPopularSuggestions.length > POPULAR_SUGGESTIONS_PAGE_SIZE;
  const arePopularSuggestionsExpanded =
    visiblePopularSuggestionCount > POPULAR_SUGGESTIONS_PAGE_SIZE;

  const togglePopularSuggestions = () => {
    setVisiblePopularSuggestionCount(
      arePopularSuggestionsExpanded ? POPULAR_SUGGESTIONS_PAGE_SIZE : allPopularSuggestions.length,
    );
  };

  const isSearching = isLoading || (isTyping && query.trim().length >= 1);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    const savedHistory = localStorage.getItem('search_history');
    if (savedHistory) {
      const normalizedHistory = (JSON.parse(savedHistory) as string[])
        .map(normalizeSearchQuery)
        .filter(Boolean);

      setHistory(normalizedHistory);
      localStorage.setItem('search_history', JSON.stringify(normalizedHistory));
    }
  }, []);

  // Search logic — real API call
  useEffect(() => {
    const normalizedQuery = debouncedQuery.trim();
    if (normalizedQuery.length < 1) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);

    productApi
      .getProducts({ q: normalizedQuery, limit: 8 }, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setResults(res.data ?? []);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResults([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [debouncedQuery, pricingTier]);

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
    const trimmedTerm = normalizeSearchQuery(term);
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
    const trimmed = normalizeSearchQuery(term);
    if (!trimmed) return;
    setQuery(trimmed);
    saveToHistory(trimmed);
    closeMobileSearch();
    if (onClose) onClose();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedQuery = normalizeSearchQuery(query);
    if (normalizedQuery) {
      saveToHistory(normalizedQuery);
      closeMobileSearch();
      if (onClose) onClose();
      router.push(`/search?q=${encodeURIComponent(normalizedQuery)}`);
    }
  };

  const handleFocus = () => {
    if (window.innerWidth < 768) {
      setIsMobileSearch(true);
    } else {
      setIsOpen(true);
    }
  };

  const closeMobileSearch = () => {
    setIsMobileSearch(false);
    setIsOpen(false);
  };

  const searchContent = (
    <div
      className={`${isMobileSearch ? 'fixed inset-0 z-10002 bg-white flex flex-col h-dvh w-screen animate-in slide-in-from-bottom duration-300' : 'relative w-full'}`}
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
              aria-label="Close search"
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
            maxLength={MAX_SEARCH_QUERY_LENGTH}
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
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}

            {isMobileSearch && (
              <button
                type="submit"
                disabled={isSearching}
                className="p-1.5 text-white bg-primary-400 rounded-full hover:bg-primary-400/20 transition-colors mr-1 disabled:opacity-50"
                aria-label="Search"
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
        <>
          <div className="flex-1 min-h-0 bg-white overflow-y-auto p-4 scrollbar-hide">
            {/* 1. Recent Searches */}
            {query.trim().length <= 1 && history.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-primary-500 flex items-center gap-2">
                    <Clock size={16} />
                    Recent Searches
                  </span>
                  <button
                    type="button"
                    onClick={clearAllHistory}
                    className="text-sm text-primary-500 hover:opacity-80 transition-opacity font-medium"
                  >
                    Clear all
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {history.map((term, index) => (
                    <div
                      key={index}
                      className="flex max-w-full items-center gap-1 bg-white border border-primary-100 hover:border-primary-400 hover:bg-primary-50 rounded-full pl-3 pr-1 py-1.5 transition-all cursor-pointer"
                    >
                      <button
                        type="button"
                        onClick={() => handleTagClick(term)}
                        className="min-w-0 max-w-72 truncate text-sm text-gray-600 hover:text-primary-500 font-medium cursor-pointer"
                        title={term}
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromHistory(term)}
                        className="p-1 text-primary-400 hover:bg-primary-400/10 rounded-full"
                        aria-label={`Remove ${term} from recent searches`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Popular Suggestions — hide when there are search results */}
            {query.trim().length <= 1 && (
              <div className="mb-6">
                <div className="mb-3">
                  <span className="text-sm font-medium text-primary-500 flex items-center gap-2">
                    <TrendingUp size={16} />
                    Popular Right Now
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {visiblePopularSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => handleTagClick(suggestion)}
                      className="max-w-full truncate px-4 py-2 bg-white border border-primary-100 hover:border-primary-400 hover:bg-primary-50 rounded-full text-sm hover:text-primary-500 transition-all font-medium text-gray-600 cursor-pointer"
                      title={suggestion}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
                {canTogglePopularSuggestions && (
                  <button
                    type="button"
                    onClick={togglePopularSuggestions}
                    className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-primary-500 transition-colors hover:bg-primary-50"
                    aria-expanded={arePopularSuggestionsExpanded}
                  >
                    {arePopularSuggestionsExpanded ? 'Show less' : 'Show more'}
                    {arePopularSuggestionsExpanded ? (
                      <ChevronUp size={15} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={15} aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            )}

            {/* 3. Products Results */}
            {(debouncedQuery.trim().length >= 1 || isSearching) && (
              <div className=" min-h-75">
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
                    <div className="mb-3 text-sm font-medium text-primary-500 flex items-center gap-2">
                      <Package size={16} />
                      Products ({results.length})
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {results.map((product) => {
                        const pricing = getProductCardPricing(product);

                        return (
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
                              <FallbackImage
                                src={product.images?.[0]}
                                alt={product.name}
                                fill
                                fallbackVariant="thumbnail"
                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            </div>
                            <div className="flex-1 flex flex-col">
                              <span className="text-[10px] font-medium text-primary-500 bg-primary-50 px-2 py-0.5 rounded-md w-fit mb-1.5">
                                {product.category_name}
                              </span>
                              <h4 className="text-sm font-medium text-gray-900 line-clamp-2 mb-2 group-hover:text-primary-500 transition-colors">
                                {product.name}
                              </h4>
                              <div className="mt-auto font-medium text-gray-900 text-base">
                                {pricing.isVariantPrice && (
                                  <span className="mr-1 text-[10px] uppercase tracking-widest text-gray-400">
                                    From
                                  </span>
                                )}
                                £{formatPrice(pricing.price)}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="py-16 text-center">
                    <div className="relative w-16 h-16 mx-auto mb-5">
                      <div className="absolute inset-0 bg-primary-200 rounded-full blur-xl opacity-30 animate-pulse" />
                      <div className="relative w-16 h-16 bg-linear-to-br from-primary-50 via-white to-primary-50/30 rounded-full ring-1 ring-primary-100 flex items-center justify-center shadow-sm">
                        <Search size={26} className="text-primary-400" strokeWidth={1.5} />
                      </div>
                      <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-primary-500 border-4 border-white rounded-full" />
                    </div>
                    <p className="text-base font-medium text-primary-500 mb-1">No results found</p>
                    <p className="text-sm text-zinc-500/80 mt-1 mb-5">
                      Nothing for &quot;{debouncedQuery}&quot;
                    </p>
                    <div className="inline-flex flex-wrap justify-center gap-2">
                      <span className="text-xs text-gray-400 w-full mb-1">Try searching for:</span>
                      {visiblePopularSuggestions.map((s) => (
                        <button
                          key={s}
                          onClick={() => handleTagClick(s)}
                          className="max-w-full truncate text-xs px-3 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-500 font-medium rounded-full transition-colors border border-primary-100/50"
                          title={s}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          {debouncedQuery.trim().length >= 1 && !isSearching && results.length > 0 && (
            <div className="shrink-0 bg-white w-full py-2 px-4 z-10 shadow-[0_-12px_24px_rgb(0,0,0,0.03)]">
              <Link
                href={`/search?q=${encodeURIComponent(debouncedQuery)}`}
                onClick={() => {
                  closeMobileSearch();
                  if (onClose) onClose();
                }}
                className="group relative overflow-hidden flex items-center justify-center gap-2 w-full py-3.5 text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 rounded-2xl transition-all duration-300 shadow-lg shadow-primary-500/20 hover:shadow-primary-500/30 tracking-wide uppercase text-[11px]"
              >
                <span className="relative z-10">
                  View all results for &quot;{debouncedQuery}&quot;
                </span>
                <div className="absolute inset-0 w-1/3 h-full bg-white/15 -skew-x-12 -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700" />
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );

  if (!mounted) return null;

  if (isMobileSearch) {
    return createPortal(
      <RemoveScroll enabled={isMobileSearch}>{searchContent}</RemoveScroll>,
      document.body,
    );
  }

  if (variant === 'icon') {
    return (
      <button
        type="button"
        aria-label="Search"
        onClick={() => setIsMobileSearch(true)}
        className={`flex items-center justify-center p-1.5 text-gray-900/60 transition-all duration-500 ease-in-out hover:scale-105 hover:text-primary-400 ${className}`}
      >
        <Search size={22} strokeWidth={1.2} />
      </button>
    );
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
          maxLength={MAX_SEARCH_QUERY_LENGTH}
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
          className="flex-1 min-w-0 py-2.5 px-2 bg-transparent outline-none text-gray-900 text-base md:text-sm font-normal placeholder:text-gray-400"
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
              aria-label="Clear search"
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
          <div className="max-h-128 flex flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto p-2 custom-scrollbar">
              {/* Desktop Empty State - Recent & Popular */}
              {query.trim().length <= 1 && (
                <div className="p-3">
                  {history.length > 0 && (
                    <div className="mb-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium text-primary-500 flex items-center gap-1.5">
                          <Clock size={14} />
                          Recent Searches
                        </span>
                        <button
                          type="button"
                          onClick={clearAllHistory}
                          className="text-xs font-medium text-primary-500 hover:opacity-80 transition-opacity tracking-wider cursor-pointer"
                        >
                          Clear All
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {history.map((h) => (
                          <div
                            key={h}
                            className="group/item flex max-w-full items-center gap-1 bg-white border border-primary-100 hover:border-primary-400 hover:bg-primary-50 px-3 py-1.5 rounded-full transition-all cursor-pointer"
                          >
                            <button
                              onClick={() => handleTagClick(h)}
                              className="min-w-0 max-w-80 truncate text-sm text-gray-600 hover:text-primary-500 font-normal cursor-pointer"
                              title={h}
                            >
                              {h}
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFromHistory(h);
                              }}
                              className="text-primary-400 hover:bg-primary-400/10 rounded-full p-0.5 transition-colors ml-1"
                              aria-label={`Remove ${h} from recent searches`}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="text-xs font-medium text-primary-500 flex items-center gap-1.5 mb-3">
                      <TrendingUp size={14} />
                      Popular Right Now
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {visiblePopularSuggestions.map((h) => (
                        <button
                          key={h}
                          onClick={() => handleTagClick(h)}
                          className="max-w-full truncate text-sm bg-white border border-primary-100 hover:border-primary-400 hover:bg-primary-50 px-3 py-1.5 rounded-full text-gray-600 hover:text-primary-500 font-normal cursor-pointer transition-all"
                          title={h}
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                    {canTogglePopularSuggestions && (
                      <button
                        type="button"
                        onClick={togglePopularSuggestions}
                        className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-primary-500 transition-colors hover:bg-primary-50"
                        aria-expanded={arePopularSuggestionsExpanded}
                      >
                        {arePopularSuggestionsExpanded ? 'Show less' : 'Show more'}
                        {arePopularSuggestionsExpanded ? (
                          <ChevronUp size={14} aria-hidden="true" />
                        ) : (
                          <ChevronDown size={14} aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Desktop Results */}
              {(debouncedQuery.trim().length >= 1 || isSearching) && (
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
                      <div className="px-3 py-2 text-sm font-medium text-primary-500 flex items-center gap-1.5 mb-1">
                        <Package size={14} />
                        Products ({results.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {results.map((p) => {
                          const pricing = getProductCardPricing(p);

                          return (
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
                                <FallbackImage
                                  src={p.images?.[0]}
                                  alt={p.name}
                                  fill
                                  fallbackVariant="thumbnail"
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
                                <div className="mt-auto font-medium text-gray-900 text-base">
                                  {pricing.isVariantPrice && (
                                    <span className="mr-1 text-[10px] uppercase tracking-widest text-gray-400">
                                      From
                                    </span>
                                  )}
                                  £{formatPrice(pricing.price)}
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="py-12 px-4 text-center">
                      <div className="relative w-12 h-12 mx-auto mb-4">
                        <div className="absolute inset-0 bg-primary-200 rounded-full blur-xl opacity-25 animate-pulse" />
                        <div className="relative w-12 h-12 bg-linear-to-br from-primary-50 via-white to-primary-50/30 rounded-full ring-1 ring-primary-100 flex items-center justify-center shadow-sm">
                          <Search size={18} className="text-primary-400" strokeWidth={1.5} />
                        </div>
                        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-primary-500 border-[3px] border-white rounded-full" />
                      </div>
                      <p className="text-sm font-medium text-primary-500 mb-1">No results found</p>
                      <p className="text-xs text-zinc-500/80">
                        Try checking for typos or using different keywords.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {debouncedQuery.trim().length >= 1 && !isSearching && results.length > 0 && (
              <div className="shrink-0 bg-white py-2 px-4 z-10 shadow-[0_-8px_16px_rgb(0,0,0,0.03)]">
                <Link
                  href={`/search?q=${encodeURIComponent(debouncedQuery)}`}
                  onClick={() => {
                    setIsOpen(false);
                    if (onClose) onClose();
                  }}
                  className="group relative overflow-hidden flex items-center justify-center gap-2 w-full py-3 text-white font-medium bg-primary-500 hover:bg-primary-600 rounded-xl transition-all duration-300 shadow-md shadow-primary-500/20 tracking-wide uppercase text-[11px]"
                >
                  <span className="relative z-10">
                    View all results for &quot;{debouncedQuery}&quot;
                  </span>
                  <div className="absolute inset-0 w-1/3 h-full bg-white/15 -skew-x-12 -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
