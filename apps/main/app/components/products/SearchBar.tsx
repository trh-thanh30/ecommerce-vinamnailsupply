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
      className={`${isMobileSearch ? 'fixed inset-0 z-10002 bg-[#fff9f3] flex flex-col animate-in slide-in-from-bottom duration-300' : 'relative w-full'}`}
    >
      {/* Search Header (Input Area) */}
      <div className={`${isMobileSearch ? 'p-4 border-b border-[#eaddcf]' : ''}`}>
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className={`flex items-center bg-white border border-[#eaddcf] rounded-full transition-all hover:ring-2 hover:ring-emerald/10 group relative ${className} ${isMobileSearch ? 'ring-2 ring-emerald bg-white shadow-sm h-12' : ''}`}
        >
          {isMobileSearch && (
            <button
              type="button"
              onClick={closeMobileSearch}
              className="pl-4 text-emerald/60 hover:text-emerald transition-colors shrink-0"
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
            className="flex-1 min-w-0 px-5 py-2.5 bg-transparent outline-none text-emerald text-sm font-semibold placeholder:text-emerald/30"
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
                className="p-2 text-emerald/30 hover:text-emerald transition-colors"
              >
                <X size={16} />
              </button>
            )}

            <button
              type="submit"
              className="p-2 text-emerald transition-all duration-500 ease-in-out hover:scale-110 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 size={20} className="animate-spin text-emerald" />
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
          className={`${isMobileSearch ? 'flex-1 bg-[#fff9f3]' : 'absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-[#eaddcf] z-50 overflow-hidden'}`}
        >
          <div
            className={`${isMobileSearch ? 'h-full' : 'max-h-[400px]'} overflow-y-auto p-4 scrollbar-hide`}
          >
            {/* 1. Recent Searches */}
            {query.trim().length <= 1 && history.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between py-2 mb-2">
                  <span className="text-[11px]  text-emerald/40 uppercase tracking-widest flex items-center gap-1.5 font-bold">
                    <Clock size={14} className="text-emerald" />
                    Recent Searches
                  </span>
                  <button
                    type="button"
                    onClick={clearAllHistory}
                    className="text-[11px]  text-emerald flex items-center gap-1 font-black"
                  >
                    <Trash2 size={12} />
                    CLEAR
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {history.map((term, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 bg-[#fff9f3]/50 border border-[#eaddcf] rounded-full px-4 py-2 transition-all active:scale-95"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          saveToHistory(term);
                        }}
                        className="text-sm text-emerald font-bold"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromHistory(term)}
                        className="text-emerald/30 hover:text-red-500"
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
                  <span className="text-[11px]  text-emerald/40 uppercase tracking-widest flex items-center gap-1.5 font-bold">
                    <TrendingUp size={14} className="text-emerald" />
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
                      className="px-5 py-2 bg-white border border-[#eaddcf] hover:border-emerald rounded-full text-sm text-emerald/70 font-bold transition-all shadow-sm active:bg-emerald/5 active:scale-95"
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
                    <Loader2 size={40} className="animate-spin text-emerald" />
                    <span className="text-sm font-black text-emerald/40 animate-pulse uppercase tracking-widest">
                      Searching...
                    </span>
                  </div>
                ) : results.length > 0 ? (
                  <>
                    <div className="py-2 mb-4 text-[11px]  text-emerald/40 uppercase tracking-widest border-b border-[#eaddcf] flex items-center gap-1.5 font-bold">
                      <Package size={14} className="text-emerald" />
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
                          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white shrink-0 relative shadow-sm border border-[#eaddcf]">
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0 border-b border-[#eaddcf]/50 pb-4 h-full flex flex-col justify-center">
                            <h4 className="text-[15px] font-black text-emerald truncate group-active:text-primary-pink">
                              {product.name}
                            </h4>
                            <div className="flex items-center justify-between mt-1">
                              <p className="text-[10px] text-emerald/50 font-black uppercase tracking-widest">
                                {product.category}
                              </p>
                              <span className="text-sm font-black text-emerald">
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
                    <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-[#eaddcf]">
                      <Search size={40} className="text-emerald/20" />
                    </div>
                    <p className="text-base font-black text-emerald uppercase tracking-widest">
                      No results found
                    </p>
                    <p className="text-sm text-emerald/50 mt-2 px-10 font-medium">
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
        className={`flex items-center bg-white border border-[#eaddcf] rounded-full transition-all hover:border-emerald/50 group relative ${className}`}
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
          className="flex-1 min-w-0 px-5 py-2.5 bg-transparent outline-none text-emerald text-sm font-bold placeholder:text-emerald/30"
        />
        <div className="flex items-center shrink-0 pr-3">
          {query && (
            <button
              type="button"
              onClick={() => {
                clearSearch();
                setResults([]);
              }}
              className="p-2 text-emerald/30 hover:text-emerald"
            >
              <X size={16} />
            </button>
          )}
          <button type="submit" className="p-2 text-emerald hover:scale-110 transition-transform">
            <Search size={20} />
          </button>
        </div>
      </form>

      {/* Desktop Dropdown */}
      {isOpen && !isMobileSearch && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-[#eaddcf] z-50 overflow-hidden">
          <div className="max-h-[400px] overflow-y-auto p-3 scrollbar-hide">
            {query.trim().length <= 1 && history.length > 0 && (
              <div className="p-2 border-b border-[#eaddcf]/30 mb-2">
                <span className="text-[10px] font-black text-emerald/40 uppercase tracking-widest flex items-center gap-1.5">
                  <Clock size={12} className="text-emerald" />
                  Recent
                </span>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {history.map((h) => (
                    <button
                      key={h}
                      onClick={() => setQuery(h)}
                      className="text-xs bg-[#fff9f3]/50 border border-[#eaddcf] px-3 py-1.5 rounded-full text-emerald font-bold hover:bg-[#fff9f3] transition-colors"
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {results.length > 0 ? (
              <>
                <div className="px-2 py-2 text-[10px] font-black text-emerald/40 uppercase tracking-widest flex items-center gap-1.5">
                  <Package size={12} className="text-emerald" />
                  Quick Results
                </div>
                <div className="space-y-1">
                  {results.slice(0, 5).map((p) => (
                    <Link
                      key={p.id}
                      href={`/product/${p.id}`}
                      className="flex items-center gap-3 p-2 hover:bg-[#fff9f3]/50 rounded-xl transition-colors group"
                    >
                      <div className="w-12 h-12 relative bg-white border border-[#eaddcf] rounded-lg overflow-hidden shrink-0 shadow-sm">
                        <Image src={p.image} alt={p.name} fill className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-black text-emerald truncate group-hover:text-primary-pink transition-colors">
                          {p.name}
                        </div>
                        <div className="text-[10px] font-bold text-emerald/40 uppercase tracking-widest">
                          {p.category}
                        </div>
                      </div>
                      <div className="text-sm font-black text-emerald pr-1">£{p.price}</div>
                    </Link>
                  ))}
                </div>
              </>
            ) : (
              debouncedQuery.length > 1 &&
              !isLoading && (
                <div className="p-8 text-center">
                  <p className="text-sm font-black text-emerald/40 uppercase tracking-widest">
                    No results found
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
