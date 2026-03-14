'use client';
import { Search, X, Loader2, Clock, Trash2, ArrowLeft, TrendingUp, Package } from 'lucide-react';
import Image from 'next/image';
import useSearch from '../../hooks/useSearch';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';

interface SearchResult {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
}

const POPULAR_SUGGESTIONS = [
  'CND Shellac',
  'Gel Polish',
  'Base Coat',
  'Top Coat',
  'Nail Art',
  'Diva Gel',
  'Cat Eye Polish',
];

const MOCK_RESULTS: SearchResult[] = [
  {
    id: '1',
    name: 'CND Shellac Base Coat',
    price: 15.0,
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-400x400.jpg',
    category: 'Base Coat',
  },
  {
    id: '2',
    name: 'CND Shellac Top Coat',
    price: 17.0,
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-400x400.jpg',
    category: 'Top Coat',
  },
  {
    id: '3',
    name: 'Diva 9D Cat Eye Gel',
    price: 9.0,
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/04/Diva-9D-04-300x360.jpg',
    category: 'Gel Polish',
  },
];

export default function SearchBar({ className = '' }: { className?: string }) {
  const { query, setQuery, debouncedQuery, clearSearch } = useSearch();
  const [results, setResults] = useState<SearchResult[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isMobileSearch, setIsMobileSearch] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    const savedHistory = localStorage.getItem('search_history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  // Search logic
  useEffect(() => {
    if (debouncedQuery.trim().length > 1) {
      setIsLoading(true);
      setIsOpen(true);
      const timer = setTimeout(() => {
        const filtered = MOCK_RESULTS.filter((item) =>
          item.name.toLowerCase().includes(debouncedQuery.toLowerCase()),
        );
        setResults(filtered);
        setIsLoading(false);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setResults([]);
    }
  }, [debouncedQuery]);

  // Click outside handler (Desktop only)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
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
    const newHistory = [trimmedTerm, ...history.filter((h) => h !== trimmedTerm)].slice(0, 5);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      saveToHistory(query);
      closeMobileSearch();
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
      className={`${isMobileSearch ? 'fixed inset-0 z-[10002] bg-white flex flex-col animate-in slide-in-from-bottom duration-300' : 'relative w-full'}`}
    >
      {/* Search Header (Input Area) */}
      <div className={`${isMobileSearch ? 'p-4 border-b border-gray-100' : ''}`}>
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className={`flex items-center bg-secondary rounded-full transition-all hover:ring-2 hover:ring-pink-200 group relative ${className} ${isMobileSearch ? 'ring-2 ring-pink-500 bg-white shadow-sm h-12' : ''}`}
        >
          {isMobileSearch && (
            <button
              type="button"
              onClick={closeMobileSearch}
              className="pl-4 text-gray-500 hover:text-primary transition-colors shrink-0"
            >
              <ArrowLeft size={20} />
            </button>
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
            placeholder="Search products..."
            className="flex-1 min-w-0 px-4 py-2.5 bg-transparent outline-none text-primary text-base font-medium"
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
                className="p-2 text-gray-400 hover:text-primary transition-colors"
              >
                <X size={16} />
              </button>
            )}

            <button
              type="submit"
              className="p-2 text-primary transition-all duration-500 ease-in-out hover:scale-110 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 size={20} className="animate-spin text-pink-500" />
              ) : (
                <Search size={20} />
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Results / Suggestions Area */}
      {(isOpen || isMobileSearch) && (
        <div
          className={`${isMobileSearch ? 'flex-1 bg-white' : 'absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden'}`}
        >
          <div
            className={`${isMobileSearch ? 'h-full' : 'max-h-[400px]'} overflow-y-auto p-4 scrollbar-hide`}
          >
            {/* 1. Recent Searches */}
            {query.trim().length <= 1 && history.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between py-2 mb-2">
                  <span className="text-[11px]  text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Clock size={14} className="text-pink-500" />
                    Recent Searches
                  </span>
                  <button
                    type="button"
                    onClick={clearAllHistory}
                    className="text-[11px]  text-pink-500 flex items-center gap-1"
                  >
                    <Trash2 size={12} />
                    CLEAR
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {history.map((term, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-full px-4 py-2 transition-all active:scale-95"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          saveToHistory(term);
                        }}
                        className="text-sm text-gray-700 font-semibold"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromHistory(term)}
                        className="text-gray-300 hover:text-red-500"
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
              <div className="mb-8">
                <div className="py-2 mb-3">
                  <span className="text-[11px]  text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-pink-500" />
                    Popular Suggestions
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {POPULAR_SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        setQuery(suggestion);
                        saveToHistory(suggestion);
                        inputRef.current?.focus();
                      }}
                      className="px-5 py-2 bg-white border border-gray-200 hover:border-pink-300 rounded-full text-sm text-gray-600 font-medium transition-all shadow-sm active:bg-pink-50 active:scale-95"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Products Results */}
            {debouncedQuery.trim().length > 1 && (
              <div className="pb-20">
                {isLoading ? (
                  <div className="py-20 text-center flex flex-col items-center justify-center gap-4">
                    <Loader2 size={40} className="animate-spin text-pink-500" />
                    <span className="text-sm font-bold text-gray-400 animate-pulse">
                      SEARCHING...
                    </span>
                  </div>
                ) : results.length > 0 ? (
                  <>
                    <div className="py-2 mb-4 text-[11px]  text-gray-400 uppercase tracking-widest border-b border-gray-50 flex items-center gap-1.5">
                      <Package size={14} className="text-pink-500" />
                      Product Results ({results.length})
                    </div>
                    <div className="space-y-4">
                      {results.map((product) => (
                        <Link
                          key={product.id}
                          href={`/product/${product.id}`}
                          onClick={closeMobileSearch}
                          className="flex items-center gap-4 group"
                        >
                          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gray-50 shrink-0 relative shadow-sm border border-gray-100">
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0 border-b border-gray-50 pb-4 h-full flex flex-col justify-center">
                            <h4 className="text-[15px] font-bold text-gray-900 truncate group-active:text-pink-600">
                              {product.name}
                            </h4>
                            <div className="flex items-center justify-between mt-1">
                              <p className="text-[10px] text-gray-400 font-black uppercase tracking-tighter">
                                {product.category}
                              </p>
                              <span className="text-sm font-black text-pink-600">
                                £{product.price.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="py-20 text-center">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Search size={40} className="text-gray-200" />
                    </div>
                    <p className="text-base font-bold text-gray-900">No results found</p>
                    <p className="text-sm text-gray-500 mt-2 px-10">
                      We couldn&apos;t find anything for &quot;{debouncedQuery}&quot;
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

  if (!mounted) return null;

  // Render Portal if mobile search is active, otherwise render normally
  if (isMobileSearch) {
    return createPortal(searchContent, document.body);
  }

  return (
    <div className="relative w-full">
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className={`flex items-center bg-zinc-100 border border-zinc-200 rounded-full transition-all hover:border-zinc-300 group relative ${className}`}
      >
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={handleFocus}
          placeholder="Search products..."
          className="flex-1 min-w-0 px-5 py-2 bg-transparent outline-none text-zinc-800 text-sm font-medium"
        />
        <div className="flex items-center shrink-0 pr-3">
          {query && (
            <button
              type="button"
              onClick={() => {
                clearSearch();
                setResults([]);
              }}
              className="p-2 text-gray-400"
            >
              <X size={16} />
            </button>
          )}
          <button type="submit" className="p-2 text-pink-500">
            <Search size={20} />
          </button>
        </div>
      </form>

      {/* Desktop Dropdown */}
      {isOpen && !isMobileSearch && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden">
          <div className="max-h-[400px] overflow-y-auto p-2">
            {/* Simplified desktop results for brevity, same logic as above */}
            {query.trim().length <= 1 && history.length > 0 && (
              <div className="p-2 border-b border-gray-50 mb-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1.5">
                  <Clock size={12} className="text-pink-500" />
                  Recent
                </span>
                <div className="flex flex-wrap gap-1 mt-2">
                  {history.map((h) => (
                    <button
                      key={h}
                      onClick={() => setQuery(h)}
                      className="text-xs bg-gray-50 px-2 py-1 rounded-md"
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {results.length > 0 ? (
              <>
                <div className="px-2 py-1 text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1.5">
                  <Package size={12} className="text-pink-500" />
                  Results
                </div>
                {results.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.id}`}
                    className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg"
                  >
                    <div className="w-10 h-10 relative bg-gray-100 rounded-md overflow-hidden">
                      <Image src={p.image} alt={p.name} fill className="object-cover" />
                    </div>
                    <span className="text-sm font-medium truncate">{p.name}</span>
                  </Link>
                ))}
              </>
            ) : (
              debouncedQuery.length > 1 &&
              !isLoading && <div className="p-4 text-center text-sm text-gray-500">No results</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
