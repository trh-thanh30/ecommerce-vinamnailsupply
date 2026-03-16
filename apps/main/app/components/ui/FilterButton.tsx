'use client';

import React from 'react';
import { SlidersHorizontal } from 'lucide-react';

interface FilterButtonProps {
  onClick?: () => void;
  className?: string;
  label?: string;
}

const FilterButton = ({ onClick, className = '', label = 'Filters' }: FilterButtonProps) => {
  return (
    <button
      onClick={onClick}
      className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2 border border-[#eaddcf] text-emerald hover:text-primary-pink hover:border-primary-pink transition-all rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm bg-white ${className}`}
    >
      <SlidersHorizontal size={14} />
      <span>{label}</span>
    </button>
  );
};

export default FilterButton;
