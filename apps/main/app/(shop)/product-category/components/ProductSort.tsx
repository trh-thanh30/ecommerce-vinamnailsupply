'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

export type SortType = 'default' | 'popularity' | 'latest' | 'price-low' | 'price-high';

interface ProductSortProps {
  sortBy: string;
  onSortChange: (value: SortType) => void;
}

const ProductSort: React.FC<ProductSortProps> = ({ sortBy, onSortChange }) => {
  return (
    <div className="relative group">
      <select
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value as SortType)}
        className="appearance-none bg-transparent pr-8 py-1 text-[11px] font-medium uppercase tracking-widest text-zinc-900 focus:outline-none cursor-pointer"
      >
        <option value="default">Default sorting</option>
        <option value="popularity">Sort by popularity</option>
        <option value="latest">Sort by latest</option>
        <option value="price-low">Price: Low to High</option>
        <option value="price-high">Price: High to Low</option>
      </select>
      <ChevronDown
        size={12}
        className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400"
      />
    </div>
  );
};

export default ProductSort;
