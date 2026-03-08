'use client';
import { Search, X, Loader2, Clock, Trash2 } from 'lucide-react';
import Image from 'next/image';
import useSearch from '../../hooks/useSearch';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

interface SearchResult {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
}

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
  const [isLoading, setIsLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Load history from localStorage on mount
  useEffect(() => {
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

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const saveToHistory = (term: string) => {
    const trimmedTerm = term.trim();
    if (!trimmedTerm) return;

    const newHistory = [trimmedTerm, ...history.filter((h) => h !== trimmedTerm)].slice(0, 5); // Keep last 5 searches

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
      setIsOpen(false);
      console.log('Searching for:', query);
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className={`flex flex-1 max-w-full items-center bg-secondary rounded-full transition-all hover:ring-2 hover:ring-pink-200 group relative ${className}`}
    >
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        placeholder="Search products..."
        className="flex-1 px-4 py-2 bg-transparent outline-none text-primary"
      />

      {query && (
        <button
          type="button"
          onClick={() => {
            clearSearch();
            setResults([]);
          }}
          className="px-2 text-gray-400 hover:text-primary transition-colors"
        >
          <X size={16} />
        </button>
      )}

      <button
        type="submit"
        className="pr-4 text-primary transition-all duration-500 ease-in-out hover:scale-110 cursor-pointer"
      >
        {isLoading ? (
          <Loader2 size={20} className="animate-spin text-pink-500" />
        ) : (
          <Search size={20} />
        )}
      </button>

      {/* Dropdown UI */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
          <div className="max-h-[400px] overflow-y-auto p-2">
            {/* 1. History Section - Show when input is empty or query is short */}
            {query.trim().length <= 1 && history.length > 0 && (
              <div className="mb-2">
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Recent Searches
                  </span>
                  <button
                    type="button"
                    onClick={clearAllHistory}
                    className="text-[10px] font-bold text-pink-500 hover:text-pink-700 transition-colors flex items-center gap-1"
                  >
                    <Trash2 size={10} />
                    CLEAR ALL
                  </button>
                </div>
                {history.map((term, index) => (
                  <div
                    key={index}
                    className="flex items-center group/item hover:bg-gray-50 rounded-xl"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        saveToHistory(term);
                      }}
                      className="flex-1 flex items-center gap-3 p-2 text-left"
                    >
                      <Clock size={14} className="text-gray-400" />
                      <span className="text-sm text-gray-700 truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromHistory(term)}
                      className="p-2 text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover/item:opacity-100"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* 2. Results Section */}
            {debouncedQuery.trim().length > 1 &&
              (isLoading ? (
                <div className="p-4 text-center text-gray-500 flex items-center justify-center gap-2">
                  <Loader2 size={16} className="animate-spin" />
                  Searching...
                </div>
              ) : results.length > 0 ? (
                <>
                  <div className="px-3 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Products
                  </div>
                  {results.map((product) => (
                    <Link
                      key={product.id}
                      href={`/product/${product.id}`}
                      onClick={() => {
                        saveToHistory(debouncedQuery);
                        setIsOpen(false);
                      }}
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-xl transition-colors group"
                    >
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-50 shrink-0 relative">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-gray-900 truncate">
                          {product.name}
                        </h4>
                        <p className="text-[10px] text-gray-500 uppercase">{product.category}</p>
                      </div>
                      <div className="text-sm font-bold text-pink-600">
                        £{product.price.toFixed(2)}
                      </div>
                    </Link>
                  ))}
                </>
              ) : (
                <div className="p-6 text-center text-sm text-gray-500">
                  No results for &quot;{debouncedQuery}&quot;
                </div>
              ))}

            {/* 3. Empty State (No history, No query) */}
            {query.trim().length <= 1 && history.length === 0 && (
              <div className="p-4 text-center text-xs text-gray-400">
                Start typing to search for products...
              </div>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
