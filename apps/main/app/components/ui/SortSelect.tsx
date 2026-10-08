'use client';

import { ArrowUpDown, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface SortOption {
  value: string;
  label: string;
}

interface SortSelectProps {
  value: string;
  onSelect: (value: string) => void;
  options?: SortOption[];
  className?: string;
  align?: 'left' | 'right';
}

const DEFAULT_OPTIONS: SortOption[] = [
  { value: 'menu_order', label: 'Default sorting' },
  { value: 'best-selling', label: 'Sort by best sellers' },
  { value: 'popularity', label: 'Sort by popularity' },
  { value: 'date', label: 'Sort by latest' },
  { value: 'price', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

const SortSelect = ({
  value,
  onSelect,
  options = DEFAULT_OPTIONS,
  className = '',
  align = 'right',
}: SortSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeOption = options.find((o) => o.value === value) || options[0];

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white border border-primary-400 px-3 py-1.5 hover:cursor-pointer transition-all whitespace-nowrap text-sm font-medium text-primary-400"
      >
        <ArrowUpDown size={14} className="md:hidden" />
        <span className="text-zinc-400 mr-0.5 font-medium hidden md:inline">Sort by:</span>
        <span className="hidden sm:inline">{activeOption?.label}</span>
        <ChevronDown
          size={14}
          className={`text-zinc-400 transition-transform duration-200 hidden sm:inline ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute z-50 mt-2 w-56 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-black/5 focus:outline-none animate-in fade-in slide-in-from-top-2 duration-200 
          ${align === 'left' ? 'left-0 origin-top-left' : 'right-0 origin-top-right'}
        `}
        >
          <div className="space-y-0.5 p-1">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  onSelect(option.value);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors
                  ${value === option.value ? 'bg-zinc-50 text-zinc-900 font-medium' : 'text-zinc-600 hover:bg-gray-50 hover:text-zinc-900'}
                `}
              >
                <span className="truncate">{option.label}</span>
                {value === option.value && (
                  <svg
                    className="ml-auto h-4 w-4 text-zinc-900"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SortSelect;
