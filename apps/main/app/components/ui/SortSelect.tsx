'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SortOption {
  value: string;
  label: string;
}

interface SortSelectProps {
  value?: string;
  onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  options?: SortOption[];
  className?: string;
  name?: string;
}

const DEFAULT_OPTIONS: SortOption[] = [
  { value: 'menu_order', label: 'Default sorting' },
  { value: 'popularity', label: 'Sort by popularity' },
  { value: 'date', label: 'Sort by latest' },
  { value: 'price', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

const SortSelect = ({
  value,
  onChange,
  options = DEFAULT_OPTIONS,
  className = '',
  name = 'orderby',
}: SortSelectProps) => {
  return (
    <div className={`relative group flex-1 md:flex-none ${className}`}>
      <select
        name={name}
        value={value}
        onChange={onChange}
        className="w-full bg-white border border-[#eaddcf] text-emerald group-hover:text-primary-pink group-hover:border-primary-pink text-[10px] font-black uppercase tracking-widest py-2 pl-4 pr-10 rounded-full appearance-none outline-none transition-colors cursor-pointer shadow-sm"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald group-hover:text-primary-pink pointer-events-none transition-colors"
      />
    </div>
  );
};

export default SortSelect;
