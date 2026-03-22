'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ItemsPerPageSelectorProps {
  value: number;
  onChange: (value: number) => void;
}

const OPTIONS = [10, 15, 20, 25, 30, 50];

export default function ItemsPerPageSelector({ value, onChange }: ItemsPerPageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative flex items-center gap-2 select-none" ref={dropdownRef}>
      <span className="text-xs font-semibold text-zinc-700 uppercase tracking-widest hidden sm:inline">
        Items per page
      </span>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-white border border-zinc-50 rounded-full text-xs font-bold text-zinc-700 hover:border-zinc-100 transition-colors shadow-xs"
      >
        {value}
        <ChevronDown
          size={12}
          className={cn('transition-transform duration-200', isOpen && 'rotate-180')}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 w-28 p-1.5 mt-1.5 bg-white border border-zinc-50 rounded-lg shadow-sm z-50 overflow-hidden py-1 animate-in fade-in zoom-in-95 duration-200">
          {OPTIONS.map((option) => (
            <button
              key={option}
              onClick={() => {
                onChange(option);
                setIsOpen(false);
              }}
              className={cn(
                'w-full text-left px-4 py-2 text-xs rounded-xs font-medium transition-colors  hover:cursor-pointer',
                value === option
                  ? 'text-primary-50 bg-primary-400'
                  : 'text-zinc-600 hover:bg-zinc-50',
              )}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
